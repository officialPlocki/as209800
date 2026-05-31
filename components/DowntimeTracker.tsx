"use client";

import { useEffect, useState } from "react";

type DayAvailability = {
  date: string;
  percent: number | null;
};

type TargetStatus = {
  ip: string;
  status: "up" | "down" | "unknown" | "offline";
  lastCheckedAt: string | null;
  uptimePercent: number;
  downtimeEvents: number;
  avgLatencyMs: number | null;
  availability30dPercent: number | null;
  availability30dChecks: number;
  availability30dByDay: DayAvailability[];
};

type DatacenterStatus = {
  id: string;
  name: string;
  status: "up" | "down" | "degraded" | "offline";
  downCount: number;
  targetCount: number;
  targets: TargetStatus[];
};

type Snapshot = {
  retentionDays?: number;
  observerUnreachableBoth?: boolean;
  datacenters: DatacenterStatus[];
};

function statusColor(status: DatacenterStatus["status"] | TargetStatus["status"]) {
  if (status === "up") return "text-accent";
  if (status === "down") return "text-red-300";
  if (status === "degraded") return "text-yellow-300";
  if (status === "offline") return "text-slate-400";
  return "text-muted";
}

function dayBarBg(percent: number | null) {
  if (percent == null) return "rgb(55 65 81 / 0.5)";
  if (percent >= 99) return "rgb(34 197 94 / 0.85)";
  if (percent >= 95) return "rgb(163 230 53 / 0.75)";
  if (percent >= 80) return "rgb(250 204 21 / 0.8)";
  return "rgb(248 113 113 / 0.85)";
}

export default function DowntimeTracker() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/downtime", { cache: "no-store" });
        if (!response.ok) throw new Error("Failed to load downtime data.");
        const payload = (await response.json()) as Snapshot;
        if (!cancelled) {
          setData(payload);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load downtime data.");
        }
      }
    }

    load();
    const timer = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  if (error) {
    return <div className="text-red-300 text-sm">{error}</div>;
  }

  if (!data) {
    return <div className="text-muted text-sm">Loading downtime tracker...</div>;
  }

  const retention = data.retentionDays ?? 30;

  const relayBad = !!data.observerUnreachableBoth;

  return (
    <div className="space-y-4">
      {relayBad ? (
        <div
          role="alert"
          className="text-sm rounded border border-border bg-slate-900/60 px-3 py-2 text-slate-200"
        >
          Überwacher sieht <span className="font-mono">1.1.1.1</span> und{" "}
          <span className="font-mono">8.8.8.8</span> innerhalb von jeweils 10&nbsp;s nicht — Ziele sind
          deshalb automatisch als <strong className="text-slate-300">offline</strong> markiert
          (keine SQLite-Messungen in diesem Intervall).
        </div>
      ) : null}
      {data.datacenters.map((dc) => (
        <div key={dc.id} className="border border-border rounded p-3 bg-black/20">
          <div className="flex items-center justify-between mb-2">
            <div className="text-white font-semibold">{dc.name}</div>
            <div className={`text-xs uppercase tracking-widest ${statusColor(dc.status)}`}>
              {dc.status}
            </div>
          </div>
          <div className="overflow-x-auto max-w-full">
            <div className="w-full min-w-0 max-w-full">
              <div className="grid min-w-0 w-full gap-3 border-b border-border pb-2 text-[11px] text-muted tracking-widest [grid-template-columns:minmax(0,2fr)_minmax(0,0.85fr)_minmax(0,0.95fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.75fr)_minmax(0,0.7fr)]">
                <div>TARGET</div>
                <div>STATUS</div>
                <div>UPTIME</div>
                <div>{retention} TAGE Ø</div>
                <div>TAGE ({retention})</div>
                <div>Ø LAT</div>
                <div>EVT</div>
              </div>
              <div className="space-y-3 pt-2 text-sm">
                {dc.targets.map((target) => (
                  <div key={target.ip} className="space-y-1.5">
                    <div className="grid min-w-0 w-full gap-3 items-center [grid-template-columns:minmax(0,2fr)_minmax(0,0.85fr)_minmax(0,0.95fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.75fr)_minmax(0,0.7fr)]">
                      <span className="font-mono text-gray-200 min-w-0 truncate" title={target.ip}>
                        {target.ip}
                      </span>
                      <span className={`text-xs ${statusColor(target.status)}`}>
                        {target.status}
                      </span>
                      <span className="text-xs text-muted">{target.uptimePercent}%</span>
                      <span className="text-xs text-muted">
                        {target.availability30dPercent == null
                          ? "—"
                          : `${target.availability30dPercent}%`}
                        {target.availability30dChecks > 0 ? (
                          <span className="block text-[10px] text-muted/80">
                            ({target.availability30dChecks} Messungen)
                          </span>
                        ) : null}
                      </span>
                      <div
                        className="flex gap-px h-5 min-w-0"
                        role="img"
                        aria-label={`Verfügbarkeit pro Tag, ${retention} Tage`}
                      >
                        {target.availability30dByDay.map((d) => (
                          <div
                            key={d.date}
                            className="min-w-[3px] flex-1 rounded-[1px]"
                            style={{ backgroundColor: dayBarBg(d.percent) }}
                            title={
                              d.percent == null
                                ? `${d.date}: keine Daten`
                                : `${d.date}: ${d.percent}% erreichbar`
                            }
                          />
                        ))}
                      </div>
                      <span className="text-xs text-muted">
                        {target.avgLatencyMs == null ? "n/a" : `${target.avgLatencyMs}ms`}
                      </span>
                      <span className="text-xs text-muted">{target.downtimeEvents}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
