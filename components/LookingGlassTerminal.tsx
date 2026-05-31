"use client";

import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";

type EntryType = "ok" | "error" | "info";

type HistoryEntry = {
  id: number;
  command: string;
  output: string[];
  ipinfoByIp: Record<string, IpInfoLite>;
  type: EntryType;
};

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

type CommandResponse = {
  output: string[];
  type: EntryType;
  limits: {
    ping: string;
    traceroute: string;
  };
};

type StreamEvent =
  | { event: "limits"; limits: CommandResponse["limits"] }
  | { event: "line"; line: string }
  | { event: "ipinfo"; ipinfo: IpInfoLite }
  | { event: "type"; type: EntryType }
  | { event: "done" };

async function executeCommand(
  command: string,
  includeIpInfo: boolean,
  handlers: {
    onLimits: (limits: CommandResponse["limits"]) => void;
    onType: (type: EntryType) => void;
    onLine: (line: string) => void;
    onIpInfo: (ipinfo: IpInfoLite) => void;
  }
) {
  const response = await fetch("/api/looking-glass", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify({ command, includeIpInfo }),
  });

  if (!response.ok) {
    let message = "Server error while running command.";
    try {
      const data = (await response.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore parse issues, use fallback message
    }
    handlers.onType("error");
    handlers.onLine(message);
    return;
  }

  if (!response.body) {
    handlers.onType("error");
    handlers.onLine("No stream returned by server.");
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const raw of lines) {
      if (!raw.trim()) continue;
      let event: StreamEvent;
      try {
        event = JSON.parse(raw) as StreamEvent;
      } catch {
        continue;
      }
      if (event.event === "limits") handlers.onLimits(event.limits);
      if (event.event === "type") handlers.onType(event.type);
      if (event.event === "line") handlers.onLine(event.line);
      if (event.event === "ipinfo") handlers.onIpInfo(event.ipinfo);
      if (event.event === "done") return;
    }
  }
}

export default function LookingGlassTerminal() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [includeIpInfo, setIncludeIpInfo] = useState(true);
  const [history, setHistory] = useState<HistoryEntry[]>([
    {
      id: 1,
      command: "help",
      type: "info",
      output: [
        "Welcome to AS209800 Looking Glass (live probe mode).",
        "Type `help` to list supported commands.",
      ],
      ipinfoByIp: {},
    },
  ]);
  const [limitsView, setLimitsView] = useState({
    ping: "0/10 per 60s",
    traceroute: "0/3 per 5min",
  });
  const idRef = useRef(2);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [history, busy]);

  function pushHistory(command: string, output: string[], type: EntryType) {
    const id = idRef.current;
    idRef.current += 1;
    setHistory((prev) => [...prev, { id, command, output, type, ipinfoByIp: {} }]);
  }

  function updateHistoryEntry(
    id: number,
    updater: (entry: HistoryEntry) => HistoryEntry
  ) {
    setHistory((prev) => prev.map((entry) => (entry.id === id ? updater(entry) : entry)));
  }

  function renderLineWithHover(line: string, ipinfoByIp: Record<string, IpInfoLite>) {
    const match = Object.keys(ipinfoByIp).find((ip) => line.includes(ip));
    if (!match) return line;

    const info = ipinfoByIp[match];
    const [before, after] = line.split(match);
    const asnNumber = info.asn.replace(/^AS/i, "");
    const bgpToolsUrl = `https://bgp.tools/as/${asnNumber}`;

    return (
      <>
        {before}
        <span className="relative inline-flex items-center group cursor-help text-accent">
          <span>{match}</span>
          <span className="absolute bottom-full left-0 z-20 hidden w-[22rem] rounded border border-border bg-black/95 p-2 text-xs text-gray-200 shadow-lg group-hover:block pointer-events-auto">
            <div>IP: {info.ip}</div>
            <div>ASN: {info.asn}</div>
            <div>AS Name: {info.as_name}</div>
            <div>AS Domain: {info.as_domain}</div>
            <div>Country Code: {info.country_code}</div>
            <div>Country: {info.country}</div>
            <div>Continent Code: {info.continent_code}</div>
            <div>Continent: {info.continent}</div>
            <a
              href={bgpToolsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-accent hover:underline"
            >
              Open in bgp.tools ↗
            </a>
          </span>
        </span>
        {after}
      </>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const command = input.trim().replace(/\s+/g, " ");
    if (!command) return;
    setInput("");

    if (command === "clear") {
      setHistory([]);
      return;
    }

    setBusy(true);
    try {
      const entryId = idRef.current;
      pushHistory(command, [], "info");

      await executeCommand(command, includeIpInfo, {
        onLimits: (limits) => setLimitsView(limits),
        onType: (type) =>
          updateHistoryEntry(entryId, (entry) => ({
            ...entry,
            type,
          })),
        onLine: (line) =>
          updateHistoryEntry(entryId, (entry) => ({
            ...entry,
            output: [...entry.output, line],
          })),
        onIpInfo: (info) =>
          updateHistoryEntry(entryId, (entry) => ({
            ...entry,
            ipinfoByIp: {
              ...entry.ipinfoByIp,
              [info.ip]: info,
            },
          })),
      });

      updateHistoryEntry(entryId, (entry) =>
        entry.output.length > 0
          ? entry
          : { ...entry, type: "error", output: ["No output received."] }
      );
    } catch {
      pushHistory(command, ["Network error while contacting server."], "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border border-border rounded-lg bg-black/40 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-panel/70">
        <div className="text-xs text-muted tracking-widest">query console</div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => setIncludeIpInfo((prev) => !prev)}
            className={`rounded border px-2 py-1 text-[11px] font-mono transition-colors ${
              includeIpInfo
                ? "border-accent/40 text-accent hover:bg-accent/10"
                : "border-border text-muted hover:bg-white/5"
            } ${busy ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            IPInfo.io Lookup {includeIpInfo ? "ON" : "OFF"}
          </button>
          <div className="text-[11px] text-muted font-mono">
            ping {limitsView.ping} | traceroute {limitsView.traceroute}
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="p-4 h-[360px] overflow-y-auto font-mono text-sm">
        {history.length === 0 && (
          <div className="text-muted text-xs">Console cleared. Type `help`.</div>
        )}
        {history.map((entry) => (
          <div key={entry.id} className="mb-4">
            <div className="text-accent">$ {entry.command}</div>
            <div
              className={
                entry.type === "error"
                  ? "text-red-300"
                  : entry.type === "info"
                    ? "text-muted"
                    : "text-gray-200"
              }
            >
              {entry.output.map((line, idx) => (
                <div key={`${entry.id}-${idx}`}>
                  {renderLineWithHover(line, entry.ipinfoByIp) as ReactNode}
                </div>
              ))}
            </div>
          </div>
        ))}
        {busy && <div className="text-muted">Running command...</div>}
      </div>

      <form onSubmit={onSubmit} className="border-t border-border p-3">
        <label htmlFor="lg-command" className="sr-only">
          Looking glass command
        </label>
        <div className="flex items-center gap-2">
          <span className="text-accent font-mono">$</span>
          <input
            id="lg-command"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
            placeholder="help"
            className="w-full bg-transparent text-gray-200 placeholder:text-muted outline-none font-mono text-sm"
          />
        </div>
      </form>
    </div>
  );
}
