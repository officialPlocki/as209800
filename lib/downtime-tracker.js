const ping = require("ping");
const { isIP } = require("node:net");
const { prisma } = require("./prisma");
const { getDowntimeConfig } = require("./downtime-targets");

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
/** Gleichzeitig 1.1.1.1 und 8.8.8.8 — Timeout je Probe (parallel, Gesamtwartezeit ~ diese Sekunden). */
const UPSTREAM_PROBE_TIMEOUT_SEC = 10;
const UPSTREAM_CF = "1.1.1.1";
const UPSTREAM_GOOGLE = "8.8.8.8";

const state = {
  startedAt: null,
  lastRunAt: null,
  running: false,
  timer: null,
  configSignature: null,
  intervalMs: 30000,
  datacenters: new Map(),
  /** Keines der beiden Relays pingbar → Messpunkt gilt als nicht vertrauenswürdig, Anzeige „offline“. */
  observerUnreachableBoth: false,
  observerRelays: null,
};

function ensureDatacenterState() {
  const config = getDowntimeConfig();
  const signature = JSON.stringify(config.datacenters);

  if (state.datacenters.size > 0 && state.configSignature === signature) {
    return config;
  }

  state.datacenters.clear();
  state.configSignature = signature;
  state.intervalMs = config.intervalMs;

  for (const dc of config.datacenters) {
    state.datacenters.set(dc.id, {
      id: dc.id,
      name: dc.name,
      targets: dc.ips.map((ip) => ({
        ip,
        status: "unknown",
        lastCheckedAt: null,
        lastUpAt: null,
        lastDownAt: null,
        totalChecks: 0,
        totalFailures: 0,
        downtimeEvents: 0,
        consecutiveFailures: 0,
        avgLatencyMs: null,
        latencySamples: [],
      })),
    });
  }

  return config;
}

function parseLatencyMs(raw) {
  const n = Number(raw);
  if (Number.isNaN(n)) return null;
  return n;
}

function updateLatency(target, latency) {
  if (latency == null) return;
  target.latencySamples.push(latency);
  if (target.latencySamples.length > 20) {
    target.latencySamples.shift();
  }
  const sum = target.latencySamples.reduce((acc, v) => acc + v, 0);
  target.avgLatencyMs = Number((sum / target.latencySamples.length).toFixed(2));
}

function pushProbe(probeBatch, dcId, target, checkedAtIso, success, latencyMs) {
  probeBatch.push({
    datacenterId: dcId,
    targetIp: target.ip,
    checkedAt: new Date(checkedAtIso),
    success,
    latencyMs,
  });
}

function ipv4PingOptions(timeoutSeconds) {
  return {
    timeout: timeoutSeconds,
    min_reply: 1,
    v6: false,
    extra:
      process.platform === "win32"
        ? ["-4", "-n", "1"]
        : ["-4", "-c", "1"],
  };
}

async function pingIpv4Reachable(ip, timeoutSeconds) {
  try {
    const result = await ping.promise.probe(ip, ipv4PingOptions(timeoutSeconds));
    return result.alive;
  } catch {
    return false;
  }
}

/**
 * Paralleler Check: wenn weder CF noch Google DNS pingbar sind, liegt die Ursache sehr wahrscheinlich
 * beim Überwacher — dann keine Infra-Probes persistieren und Anzeige „offline“.
 */
async function probeObserverRelays() {
  const checkedAt = new Date().toISOString();
  const [cloudflareReachable, googleReachable] = await Promise.all([
    pingIpv4Reachable(UPSTREAM_CF, UPSTREAM_PROBE_TIMEOUT_SEC),
    pingIpv4Reachable(UPSTREAM_GOOGLE, UPSTREAM_PROBE_TIMEOUT_SEC),
  ]);
  const unreachableBoth = !cloudflareReachable && !googleReachable;

  state.observerRelays = {
    checkedAt,
    cloudflareReachable,
    googleReachable,
    unreachableBoth,
  };
  state.observerUnreachableBoth = unreachableBoth;

  return state.observerRelays;
}

function touchTargetsCheckedAt(iso) {
  for (const dc of state.datacenters.values()) {
    for (const target of dc.targets) {
      target.lastCheckedAt = iso;
    }
  }
}

async function pingTarget(dcId, target, probeBatch) {
  const config = getDowntimeConfig();
  const ipVersion = isIP(target.ip);
  const isV6 = ipVersion === 6;
  const checkedAt = new Date().toISOString();
  target.lastCheckedAt = checkedAt;
  target.totalChecks += 1;

  const result = await ping.promise.probe(target.ip, {
    timeout: config.timeoutSeconds,
    min_reply: 1,
    v6: isV6,
    extra:
      process.platform === "win32"
        ? [isV6 ? "-6" : "-4", "-n", "1"]
        : [isV6 ? "-6" : "-4", "-c", "1"],
  });

  if (result.alive) {
    const lat = parseLatencyMs(result.time);
    target.status = "up";
    target.lastUpAt = checkedAt;
    target.consecutiveFailures = 0;
    updateLatency(target, lat);
    pushProbe(probeBatch, dcId, target, checkedAt, true, lat);
    return;
  }

  const wasUp = target.status === "up";
  target.status = "down";
  target.lastDownAt = checkedAt;
  target.totalFailures += 1;
  target.consecutiveFailures += 1;
  if (wasUp) {
    target.downtimeEvents += 1;
  }
  pushProbe(probeBatch, dcId, target, checkedAt, false, null);
}

async function persistProbes(probeBatch) {
  if (!probeBatch.length) return;
  try {
    await prisma.pingProbe.createMany({ data: probeBatch });
  } catch (e) {
    console.error("[downtime] persist probes failed:", e);
  }
}

async function pruneOldProbes() {
  try {
    const cutoff = new Date(Date.now() - RETENTION_MS);
    await prisma.pingProbe.deleteMany({ where: { checkedAt: { lt: cutoff } } });
  } catch (e) {
    console.error("[downtime] prune failed:", e);
  }
}

async function runCycle() {
  if (state.running) return;
  state.running = true;
  const probeBatch = [];

  try {
    await probeObserverRelays();

    if (state.observerUnreachableBoth) {
      const nowIso = new Date().toISOString();
      touchTargetsCheckedAt(nowIso);
      state.lastRunAt = nowIso;
      await pruneOldProbes();
      return;
    }

    for (const dc of state.datacenters.values()) {
      for (const target of dc.targets) {
        await pingTarget(dc.id, target, probeBatch);
      }
    }
    state.lastRunAt = new Date().toISOString();
    await persistProbes(probeBatch);
    await pruneOldProbes();
  } finally {
    state.running = false;
  }
}

function startDowntimeTracker() {
  const config = ensureDatacenterState();
  if (state.timer) return;

  state.startedAt = new Date().toISOString();
  runCycle();
  state.timer = setInterval(runCycle, config.intervalMs);
}

function uptimePercent(target) {
  if (target.totalChecks === 0) return 100;
  const ok = target.totalChecks - target.totalFailures;
  return Number(((ok / target.totalChecks) * 100).toFixed(2));
}

function utcDayKeys30() {
  const keys = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    keys.push(d.toISOString().slice(0, 10));
  }
  return keys;
}

function pctFromTotals(total, successes) {
  if (!total || total === 0) return null;
  return Number(((successes / total) * 100).toFixed(2));
}

async function loadHistorical30d() {
  const since = new Date(Date.now() - RETENTION_MS);
  const [summaryRows, dailyRows] = await Promise.all([
    prisma.$queryRaw`
      SELECT datacenterId, targetIp,
        CAST(COUNT(*) AS REAL) AS total,
        CAST(SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) AS REAL) AS successes
      FROM PingProbe
      WHERE checkedAt >= ${since}
      GROUP BY datacenterId, targetIp
    `,
    prisma.$queryRaw`
      SELECT datacenterId, targetIp,
        strftime('%Y-%m-%d', checkedAt) AS day,
        CAST(COUNT(*) AS REAL) AS total,
        CAST(SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) AS REAL) AS successes
      FROM PingProbe
      WHERE checkedAt >= ${since}
      GROUP BY datacenterId, targetIp, strftime('%Y-%m-%d', checkedAt)
      ORDER BY day ASC
    `,
  ]);

  const summaryMap = new Map();
  for (const row of summaryRows) {
    const total = Number(row.total);
    const successes = Number(row.successes);
    summaryMap.set(`${row.datacenterId}\0${row.targetIp}`, { total, successes });
  }

  const dailyMap = new Map();
  for (const row of dailyRows) {
    const key = `${row.datacenterId}\0${row.targetIp}`;
    if (!dailyMap.has(key)) dailyMap.set(key, new Map());
    dailyMap.get(key).set(row.day, {
      total: Number(row.total),
      successes: Number(row.successes),
    });
  }

  return { summaryMap, dailyMap };
}

async function getDowntimeSnapshot() {
  const config = ensureDatacenterState();

  let summaryMap = new Map();
  let dailyMap = new Map();
  const dayKeys = utcDayKeys30();

  try {
    const loaded = await loadHistorical30d();
    summaryMap = loaded.summaryMap;
    dailyMap = loaded.dailyMap;
  } catch (e) {
    console.error("[downtime] 30d load failed:", e);
  }

  const observerOff = !!state.observerUnreachableBoth;

  const datacenters = Array.from(state.datacenters.values()).map((dc) => {
    const targets = dc.targets.map((target) => {
      const k = `${dc.id}\0${target.ip}`;
      const agg = summaryMap.get(k);
      const availability30dPercent =
        agg && agg.total > 0 ? pctFromTotals(agg.total, agg.successes) : null;
      const availability30dChecks = agg && agg.total > 0 ? Math.round(agg.total) : 0;

      const byDay = dayKeys.map((day) => {
        const d = dailyMap.get(k)?.get(day);
        if (!d || d.total === 0) return { date: day, percent: null };
        return { date: day, percent: pctFromTotals(d.total, d.successes) };
      });

      const logicalStatus = observerOff ? "offline" : target.status;

      return {
        ip: target.ip,
        status: logicalStatus,
        lastCheckedAt: target.lastCheckedAt,
        uptimePercent: uptimePercent(target),
        downtimeEvents: target.downtimeEvents,
        avgLatencyMs: target.avgLatencyMs,
        availability30dPercent,
        availability30dChecks,
        availability30dByDay: byDay,
      };
    });

    let status;
    let downCount;
    if (observerOff) {
      status = "offline";
      downCount = targets.length;
    } else {
      downCount = dc.targets.filter((t) => t.status === "down").length;
      status =
        downCount === 0 ? "up" : downCount === targets.length ? "down" : "degraded";
    }

    return {
      id: dc.id,
      name: dc.name,
      status,
      downCount,
      targetCount: targets.length,
      targets,
    };
  });

  const relays = state.observerRelays;

  return {
    startedAt: state.startedAt,
    lastRunAt: state.lastRunAt,
    intervalMs: config.intervalMs,
    retentionDays: 30,
    observerUnreachableBoth: observerOff,
    observerRelays: relays
      ? {
          checkedAt: relays.checkedAt,
          probes: [
            { host: UPSTREAM_CF, reachable: relays.cloudflareReachable },
            { host: UPSTREAM_GOOGLE, reachable: relays.googleReachable },
          ],
        }
      : null,
    datacenters,
  };
}

module.exports = {
  startDowntimeTracker,
  getDowntimeSnapshot,
};
