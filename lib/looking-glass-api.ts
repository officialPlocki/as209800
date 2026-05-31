import ping from "ping";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { IPinfoLiteWrapper } from "node-ipinfo";
import { asnConfig } from "@/lib/asn-config";

type EntryType = "ok" | "error" | "info";
type LimitsView = { ping: string; traceroute: string };
type Bucket = { ping: number[]; traceroute: number[] };
type Hop = {
  hop: number;
  ip: string;
  rtt1: string;
  rtt2?: string;
  rtt3?: string;
};
type TracerouteInstance = {
  on(event: "pid", listener: (pid: number) => void): TracerouteInstance;
  on(
    event: "destination",
    listener: (destination: string) => void
  ): TracerouteInstance;
  on(event: "hop", listener: (hop: Hop) => void): TracerouteInstance;
  on(event: "close", listener: (code: number) => void): TracerouteInstance;
  trace(target: string): void;
};
type TracerouteCtor = new (ipVersion?: string, sendwait?: number) => TracerouteInstance;
type IpInfoLite = {
  ip: string;
  asn: string;
  as_name: string;
  as_domain: string;
  country_code: string;
  country: string;
  continent_code: string;
  continent: string;
};
type StreamEvent =
  | { event: "limits"; limits: LimitsView }
  | { event: "line"; line: string }
  | { event: "ipinfo"; ipinfo: IpInfoLite }
  | { event: "type"; type: EntryType }
  | { event: "done" };

const PING_LIMIT = { max: 10, windowMs: 60_000 };
const TRACEROUTE_LIMIT = { max: 3, windowMs: 300_000 };
const PING_TIMEOUT_MS = 12_000;
const TRACEROUTE_TIMEOUT_MS = 30_000;
const PING_PROBE_COUNT = 4;

const userBuckets = new Map<string, Bucket>();
const ipInfoCache = new Map<string, Promise<IpInfoLite | null>>();
let curiosityCount = 0;

const TracerouteClass = require("nodejs-traceroute") as TracerouteCtor;
const ipInfoToken = process.env.IPINFO_API_TOKEN?.trim();
const ipInfoClient = ipInfoToken
  ? new IPinfoLiteWrapper(ipInfoToken, undefined, 4_000)
  : null;

function pruneWindow(timestamps: number[], windowMs: number) {
  const now = Date.now();
  return timestamps.filter((ts) => now - ts <= windowMs);
}

function isValidIp(target: string) {
  return isIP(target) !== 0;
}

function isValidDomain(target: string) {
  const domain =
    /^(?=.{1,253}$)(?!-)(?:[a-zA-Z0-9-]{1,63}\.)+[a-zA-Z]{2,63}$/;
  return domain.test(target);
}

function getClientId(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0]?.trim() || "anonymous";
  const realIp = request.headers.get("x-real-ip");
  return realIp?.trim() || "anonymous";
}

function getBucket(clientId: string) {
  const existing = userBuckets.get(clientId);
  if (existing) {
    existing.ping = pruneWindow(existing.ping, PING_LIMIT.windowMs);
    existing.traceroute = pruneWindow(
      existing.traceroute,
      TRACEROUTE_LIMIT.windowMs
    );
    return existing;
  }
  const created: Bucket = { ping: [], traceroute: [] };
  userBuckets.set(clientId, created);
  return created;
}

function limitsFor(bucket: Bucket): LimitsView {
  return {
    ping: `${bucket.ping.length}/${PING_LIMIT.max} per 60s`,
    traceroute: `${bucket.traceroute.length}/${TRACEROUTE_LIMIT.max} per 5min`,
  };
}

function toNdjson(event: StreamEvent) {
  return `${JSON.stringify(event)}\n`;
}

function normalizeIpInfo(raw: unknown): IpInfoLite | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;

  const ip = typeof data.ip === "string" ? data.ip : "";
  const asn = typeof data.asn === "string" ? data.asn : "";
  const as_name =
    typeof data.as_name === "string"
      ? data.as_name
      : typeof data.asName === "string"
        ? data.asName
        : "";
  const as_domain =
    typeof data.as_domain === "string"
      ? data.as_domain
      : typeof data.asDomain === "string"
        ? data.asDomain
        : "";
  const country_code =
    typeof data.country_code === "string"
      ? data.country_code
      : typeof data.countryCode === "string"
        ? data.countryCode
        : "";
  const country = typeof data.country === "string" ? data.country : "";
  const continent_code =
    typeof data.continent_code === "string"
      ? data.continent_code
      : typeof data.continentCode === "string"
        ? data.continentCode
        : "";
  const continent = typeof data.continent === "string" ? data.continent : "";

  if (!ip || !asn || !as_name || !as_domain) return null;

  return {
    ip,
    asn,
    as_name,
    as_domain,
    country_code,
    country,
    continent_code,
    continent,
  };
}

async function lookupIpInfo(ip: string): Promise<IpInfoLite | null> {
  if (!ipInfoClient || !isValidIp(ip)) return null;

  if (!ipInfoCache.has(ip)) {
    const request = ipInfoClient
      .lookupIp(ip)
      .then((result) => {
        if (result && typeof result === "object" && "bogon" in result) {
          return null;
        }
        return normalizeIpInfo(result);
      })
      .catch(() => null);
    ipInfoCache.set(ip, request);
  }

  return ipInfoCache.get(ip) ?? null;
}

function streamStatic(type: EntryType, limits: LimitsView, lines: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(toNdjson({ event: "limits", limits })));
      controller.enqueue(encoder.encode(toNdjson({ event: "type", type })));
      for (const line of lines) {
        controller.enqueue(encoder.encode(toNdjson({ event: "line", line })));
      }
      controller.enqueue(encoder.encode(toNdjson({ event: "done" })));
      controller.close();
    },
  });
}

function streamDynamic(
  limits: LimitsView,
  initialType: EntryType,
  run: (ctx: {
    line: (line: string) => void;
    ipinfo: (info: IpInfoLite) => void;
    type: (type: EntryType) => void;
    done: () => void;
  }) => void | Promise<void>
) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      let finished = false;
      const send = (event: StreamEvent) => {
        if (!finished) controller.enqueue(encoder.encode(toNdjson(event)));
      };
      const done = () => {
        if (finished) return;
        finished = true;
        send({ event: "done" });
        controller.close();
      };

      send({ event: "limits", limits });
      send({ event: "type", type: initialType });

      Promise.resolve(
        run({
          line: (line) => send({ event: "line", line }),
          ipinfo: (ipinfo) => send({ event: "ipinfo", ipinfo }),
          type: (type) => send({ event: "type", type }),
          done,
        })
      ).catch((error: unknown) => {
        send({ event: "type", type: "error" });
        send({
          event: "line",
          line: error instanceof Error ? error.message : "Unexpected runtime error.",
        });
        done();
      });
    },
  });
}

function renderHop(hop: Hop) {
  const times = [hop.rtt1, hop.rtt2, hop.rtt3].filter(Boolean).join("  ");
  return `${hop.hop}. ${hop.ip}  ${times}`;
}

function streamPing(target: string, limits: LimitsView, includeIpInfo: boolean) {
  return streamDynamic(limits, "ok", async ({ line, ipinfo, type, done }) => {
    let aliveCount = 0;
    const startedAt = Date.now();
    line(`PING ${target} (${PING_PROBE_COUNT} probes, timeout 2s each)`);
    if (includeIpInfo) {
      const targetIpInfo = await lookupIpInfo(target);
      if (targetIpInfo) {
        ipinfo(targetIpInfo);
      }
    }

    const timeout = setTimeout(() => {
      type("error");
      line(`Timeout reached (${PING_TIMEOUT_MS / 1000}s). Ping aborted.`);
      done();
    }, PING_TIMEOUT_MS);

    const ipVersion = isIP(target);
    const isV6 = ipVersion === 6;

    for (let seq = 1; seq <= PING_PROBE_COUNT; seq += 1) {
      const result = await ping.promise.probe(target, {
        timeout: 2,
        min_reply: 1,
        v6: isV6,
        extra:
          process.platform === "win32"
            ? [isV6 ? "-6" : "-4", "-n", "1"]
            : [isV6 ? "-6" : "-4", "-c", "1"],
      });
      if (result.alive) {
        aliveCount += 1;
        line(
          `reply seq=${seq} host=${result.numeric_host || result.host} time=${result.time} ms`
        );
      } else {
        type("error");
        line(`timeout seq=${seq} (${target})`);
      }
    }

    clearTimeout(timeout);
    const lossPercent = Math.round(
      ((PING_PROBE_COUNT - aliveCount) / PING_PROBE_COUNT) * 100
    );
    const duration = Date.now() - startedAt;
    line("--- ping statistics ---");
    line(
      `${PING_PROBE_COUNT} transmitted, ${aliveCount} received, ${lossPercent}% loss, total ${duration}ms`
    );
    done();
  });
}

function streamTraceroute(
  target: string,
  limits: LimitsView,
  includeIpInfo: boolean
) {
  return streamDynamic(limits, "ok", ({ line, ipinfo, type, done }) => {
    line(`traceroute to ${target}, max 30 hops`);

    const ipVersion = isIP(target);
    const tracer =
      ipVersion === 6
        ? new TracerouteClass("ipv6")
        : ipVersion === 4
          ? new TracerouteClass("ipv4")
          : new TracerouteClass();
    let closed = false;
    let pid: number | undefined;
    let hopCount = 0;
    const pendingIpInfo = new Set<Promise<void>>();

    const timeout = setTimeout(() => {
      if (closed) return;
      type("error");
      line(`Timeout reached (${TRACEROUTE_TIMEOUT_MS / 1000}s). Traceroute aborted.`);
      if (pid) {
        try {
          process.kill(pid);
        } catch {
          // ignore if process already exited
        }
      }
      done();
    }, TRACEROUTE_TIMEOUT_MS);

    tracer
      .on("pid", (procPid) => {
        pid = procPid;
      })
      .on("destination", (destination) => {
        line(`destination resolved: ${destination}`);
      })
      .on("hop", (hop) => {
        hopCount += 1;
        line(renderHop(hop));
        const hopIp = hop.ip?.trim();
        if (!hopIp || hopIp === "*" || !isValidIp(hopIp)) return;

        if (includeIpInfo) {
          const lookup = lookupIpInfo(hopIp)
            .then((info) => {
              if (info) {
                ipinfo(info);
              }
            })
            .finally(() => {
              pendingIpInfo.delete(lookup);
            });
          pendingIpInfo.add(lookup);
        }
      })
      .on("close", async (code) => {
        if (closed) return;
        closed = true;
        clearTimeout(timeout);
        if (pendingIpInfo.size > 0) {
          await Promise.allSettled(Array.from(pendingIpInfo));
        }
        if (code !== 0) {
          type("error");
          line(`traceroute exited with code ${code}`);
        }
        if (hopCount === 0) {
          type("error");
          line("No hops returned.");
        } else {
          line(`trace finished after ${hopCount} hops`);
        }
        done();
      });

    try {
      tracer.trace(target);
    } catch (error) {
      clearTimeout(timeout);
      type("error");
      line(
        error instanceof Error
          ? error.message
          : "Failed to start traceroute process."
      );
      done();
    }
  });
}

function executeCommand(
  command: string,
  bucket: Bucket,
  includeIpInfo: boolean
) {
  const limits = limitsFor(bucket);

  if (command === "help") {
    return streamStatic("info", limits, [
      "Supported commands:",
      "  help",
      "  clear",
      "  ping <ip|domain>",
      "  traceroute <ip|domain>",
      "  show bgp summary",
      "  show bgp ipv4 unicast <prefix>",
      "  show bgp ipv6 unicast <prefix>",
      "  show route <prefix> detail",
      "  free cookie",
    ]);
  }

  if (command === "free cookie") {
    curiosityCount += 1;
    return streamStatic("ok", limits, [
      "We won't give you a cookie.. haha!",
      `This is the amount times you tried to get a cookie: ${curiosityCount}`,
    ]);
  }

  if (command.startsWith("ping ")) {
    const target = command.slice(5).trim();
    if (!isValidIp(target) && !isValidDomain(target)) {
      return streamStatic("error", limits, [
        "Invalid target. Use an IP address or domain.",
      ]);
    }
    if (bucket.ping.length >= PING_LIMIT.max) {
      return streamStatic("error", limits, [
        "Rate limit exceeded: ping is limited to 10 requests per minute.",
      ]);
    }
    bucket.ping.push(Date.now());
    return streamPing(target, limitsFor(bucket), includeIpInfo);
  }

  if (command.startsWith("traceroute ")) {
    const target = command.slice(11).trim();
    if (!isValidIp(target) && !isValidDomain(target)) {
      return streamStatic("error", limits, [
        "Invalid target. Use an IP address or domain.",
      ]);
    }
    if (bucket.traceroute.length >= TRACEROUTE_LIMIT.max) {
      return streamStatic("error", limits, [
        "Rate limit exceeded: traceroute is limited to 3 requests per 5 minutes.",
      ]);
    }
    bucket.traceroute.push(Date.now());
    return streamTraceroute(target, limitsFor(bucket), includeIpInfo);
  }

  if (command === "show bgp summary") {
    return streamStatic("ok", limits, [
      "BGP summary:",
      `ASN: ${asnConfig.asn}`,
      `Established peers: ${asnConfig.upstreams.length}`,
      `Accepted routes: ${asnConfig.routes.length}`,
      "State: Established",
    ]);
  }

  if (command.startsWith("show bgp ipv4 unicast ")) {
    const prefix = command.replace("show bgp ipv4 unicast ", "").trim();
    const route = asnConfig.routes.find((r) => r.prefix === prefix);
    if (!route) {
      return streamStatic("error", limits, [`Prefix ${prefix} not found in RIB.`]);
    }
    return streamStatic("ok", limits, [
      `BGP IPv4 route for ${route.prefix}`,
      `Origin AS: ${route.originAs}`,
      `Next hop: ${route.nextHop}`,
      `Region: ${route.region}`,
      `Status: ${route.status}`,
    ]);
  }

  if (command.startsWith("show bgp ipv6 unicast ")) {
    const prefix = command.replace("show bgp ipv6 unicast ", "").trim();
    const route = asnConfig.routes.find((r) => r.prefix === prefix);
    if (!route) {
      return streamStatic("error", limits, [`Prefix ${prefix} not found in RIB.`]);
    }
    return streamStatic("ok", limits, [
      `BGP IPv6 route for ${route.prefix}`,
      `Origin AS: ${route.originAs}`,
      `Next hop: ${route.nextHop}`,
      `Region: ${route.region}`,
      `Status: ${route.status}`,
    ]);
  }

  if (command.startsWith("show route ") && command.endsWith(" detail")) {
    const prefix = command.slice("show route ".length, -(" detail".length)).trim();
    const route = asnConfig.routes.find((r) => r.prefix === prefix);
    if (!route) {
      return streamStatic("error", limits, [`Route ${prefix} not found.`]);
    }
    return streamStatic("ok", limits, [
      `Route detail for ${route.prefix}`,
      "Protocol: BGP",
      `Origin: ${route.originAs}`,
      `Next hop: ${route.nextHop}`,
      `Location: ${route.region}`,
      `State: ${route.status}`,
    ]);
  }

  return streamStatic("error", limits, [
    "Command not supported in this console.",
    "Run `help` to see the full allowed command set.",
  ]);
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const commandInput =
    typeof body === "object" &&
    body !== null &&
    "command" in body &&
    typeof (body as { command: unknown }).command === "string"
      ? (body as { command: string }).command
      : "";
  const includeIpInfo =
    typeof body === "object" &&
    body !== null &&
    "includeIpInfo" in body &&
    typeof (body as { includeIpInfo: unknown }).includeIpInfo === "boolean"
      ? (body as { includeIpInfo: boolean }).includeIpInfo
      : true;

  const command = commandInput.trim().replace(/\s+/g, " ");
  if (!command) {
    return NextResponse.json({ error: "Command is required." }, { status: 400 });
  }

  const clientId = getClientId(request);
  const bucket = getBucket(clientId);
  const stream = executeCommand(command, bucket, includeIpInfo);

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
