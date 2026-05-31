"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  geoCircle,
  geoContains,
  geoDistance,
  geoGraticule,
  geoInterpolate,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

/** Statisch unter `/world/` (kopiert durch `npm run build` / postinstall), kein webpack-Async-Chunk. */
const MAP_DATA_URL = "/world/countries-110m.json";

const GOOD_CONNECTION_RADIUS_KM = 1250;
const EARTH_RADIUS_KM = 6371;
const GOOD_CONNECTION_RADIUS_DEG =
  (GOOD_CONNECTION_RADIUS_KM / EARTH_RADIUS_KM) * (180 / Math.PI);

export type MapMarker = {
  id: string;
  lon: number;
  lat: number;
  label?: string;
  kind: "dns" | "server";
  location?: {
    city?: string;
    region?: string;
    country?: string;
  };
  hostname?: string;
};

type Props = {
  className?: string;
  markers?: MapMarker[];
  enableAddMarkerOnClick?: boolean;
  onMarkersChange?: (markers: MapMarker[]) => void;
  autoFocusToMarkers?: boolean;
};

export default function BorderMap({
  className = "",
  markers: controlledMarkers,
  enableAddMarkerOnClick = false,
  onMarkersChange,
  autoFocusToMarkers = false,
}: Props) {
  const width = 1000;
  const height = 520;
  const viewBox = `0 0 ${width} ${height}`;

  const [geoFeatures, setGeoFeatures] = useState<any[] | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(MAP_DATA_URL, { credentials: "same-origin" })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((raw: unknown) => {
        if (cancelled) return;
        const topo = raw as unknown as Topology<{
          countries: GeometryCollection;
        }>;
        const fc = feature(topo, topo.objects.countries);
        setGeoFeatures(fc.features as any[]);
      })
      .catch(() => {
        if (!cancelled) {
          setGeoError("Kartendaten konnten nicht geladen werden.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [hoverName, setHoverName] = useState<string | null>(null);
  const [hoveredGroup, setHoveredGroup] = useState<{
    markers: MapMarker[];
    x: number;
    y: number;
  } | null>(null);
  const [rotate, setRotate] = useState<[number, number, number]>([-10, -52, 0]);
  // Start: Europe in focus, slightly zoomed in
  const [zoom, setZoom] = useState<number>(2.2);
  const [drag, setDrag] = useState<{
    active: boolean;
    startX: number;
    startY: number;
    startRotate: [number, number, number];
  }>({ active: false, startX: 0, startY: 0, startRotate: [-10, -52, 0] });

  const animRef = useRef<number | null>(null);
  const animStoppedRef = useRef(false);
  const didAutoFocusRef = useRef(false);

  const [localMarkers, setLocalMarkers] = useState<MapMarker[]>(() => []);

  // Split every country geometry into its individual polygons, so that
  // overseas territories of multi-polygon countries can be classified and
  // rendered independently of their mainland.
  const splitPolygons = useMemo(() => {
    type SplitPolygon = {
      id: string;
      name: string | null;
      polygon: { type: "Polygon"; coordinates: number[][][] };
    };
    const result: SplitPolygon[] = [];
    if (!geoFeatures) return result;
    for (let fi = 0; fi < geoFeatures.length; fi++) {
      const f = geoFeatures[fi];
      const name =
        typeof (f.properties as any)?.name === "string"
          ? ((f.properties as any).name as string)
          : null;
      const geom = (f as any).geometry;
      if (!geom) continue;
      if (geom.type === "Polygon") {
        result.push({
          id: `${name ?? `f-${fi}`}-0`,
          name,
          polygon: {
            type: "Polygon",
            coordinates: geom.coordinates as number[][][],
          },
        });
      } else if (geom.type === "MultiPolygon") {
        (geom.coordinates as number[][][][]).forEach((coords, i) => {
          result.push({
            id: `${name ?? `f-${fi}`}-${i}`,
            name,
            polygon: { type: "Polygon", coordinates: coords },
          });
        });
      }
    }
    return result;
  }, [geoFeatures]);

  const { spherePath, graticulePath, projectionCenter, project, polygonPaths } =
    useMemo(() => {
    const baseScale = Math.min(width, height) * 0.42;
    const projection = geoOrthographic()
      .rotate(rotate)
      .scale(baseScale * zoom)
      .translate([width / 2, height / 2])
      .clipAngle(90);

    const pathGen = geoPath(projection);
    const grat = geoGraticule().step([15, 15])();

    const spherePath = pathGen({ type: "Sphere" } as any) ?? "";
    const graticulePath = pathGen(grat as any) ?? "";

    const polygonPaths = splitPolygons
      .map((p) => {
        const d = pathGen(p.polygon as any);
        if (!d) return null;
        return { id: p.id, name: p.name, d };
      })
      .filter(Boolean) as { id: string; name: string | null; d: string }[];

    const projectionCenter = projection.invert?.([width / 2, height / 2]) as
      | [number, number]
      | undefined;

    const project = (lon: number, lat: number) =>
      projection([lon, lat]) as [number, number] | null;

    return {
      spherePath,
      graticulePath,
      projectionCenter,
      project,
      polygonPaths,
    };
  }, [splitPolygons, height, rotate, width, zoom]);

  // Controlled/uncontrolled markers
  const markers = controlledMarkers ?? localMarkers;

  // Project a great-circle of `GOOD_CONNECTION_RADIUS_KM` around each marker
  // into the current view so we can render it on the globe.
  const radiusPaths = useMemo(() => {
    const baseScale = Math.min(width, height) * 0.42;
    const projection = geoOrthographic()
      .rotate(rotate)
      .scale(baseScale * zoom)
      .translate([width / 2, height / 2])
      .clipAngle(90);
    const pathGen = geoPath(projection);

    const paths: string[] = [];
    for (const m of markers ?? []) {
      if (!Number.isFinite(m.lon) || !Number.isFinite(m.lat)) continue;
      const circle = geoCircle()
        .center([m.lon, m.lat])
        .radius(GOOD_CONNECTION_RADIUS_DEG)();
      const d = pathGen(circle as any);
      if (d) paths.push(d);
    }
    return paths;
  }, [markers, rotate, zoom, width, height]);

  // Classify every individual polygon (mainland, islands, overseas
  // territories…) as either "highlighted" (contains a marker), "goodNeighbor"
  // (within the connectivity radius of a marker) or absent (default dark).
  const polygonKinds = useMemo(() => {
    const radiusRad = GOOD_CONNECTION_RADIUS_KM / EARTH_RADIUS_KM;
    const sampleStepRad = 25 / EARTH_RADIUS_KM; // ~25 km sampling along edges
    const cosRadius = Math.cos(radiusRad);

    const map = new Map<string, "highlighted" | "goodNeighbor">();
    const pts = (markers ?? []).filter(
      (m) => Number.isFinite(m.lon) && Number.isFinite(m.lat)
    );
    if (pts.length === 0) return map;

    const toVec = (lon: number, lat: number): [number, number, number] => {
      const lo = (lon * Math.PI) / 180;
      const la = (lat * Math.PI) / 180;
      const cl = Math.cos(la);
      return [cl * Math.cos(lo), cl * Math.sin(lo), Math.sin(la)];
    };
    const markerVecs = pts.map((m) => toVec(m.lon, m.lat));

    const inRadius = (lon: number, lat: number): boolean => {
      const [x, y, z] = toVec(lon, lat);
      for (const [mx, my, mz] of markerVecs) {
        if (x * mx + y * my + z * mz >= cosRadius) return true;
      }
      return false;
    };

    const checkSegment = (a: number[], b: number[]): boolean => {
      if (inRadius(a[0], a[1])) return true;
      if (inRadius(b[0], b[1])) return true;
      const segLen = geoDistance([a[0], a[1]], [b[0], b[1]]);
      if (segLen <= sampleStepRad) return false;
      const steps = Math.ceil(segLen / sampleStepRad);
      const interp = geoInterpolate([a[0], a[1]], [b[0], b[1]]);
      for (let s = 1; s < steps; s++) {
        const [lon, lat] = interp(s / steps);
        if (inRadius(lon, lat)) return true;
      }
      return false;
    };

    const checkRings = (rings: number[][][]): boolean => {
      for (const ring of rings) {
        for (let i = 0; i < ring.length - 1; i++) {
          if (checkSegment(ring[i], ring[i + 1])) return true;
        }
      }
      return false;
    };

    for (const p of splitPolygons) {
      let containsMarker = false;
      for (const m of pts) {
        if (geoContains(p.polygon as any, [m.lon, m.lat])) {
          containsMarker = true;
          break;
        }
      }
      if (containsMarker) {
        map.set(p.id, "highlighted");
        continue;
      }
      if (checkRings(p.polygon.coordinates)) {
        map.set(p.id, "goodNeighbor");
      }
    }

    return map;
  }, [splitPolygons, markers]);

  const groupedMarkers = useMemo(() => {
    const groups = new Map<
      string,
      { lon: number; lat: number; markers: MapMarker[] }
    >();

    for (const m of markers ?? []) {
      const key = `${m.lon.toFixed(6)}:${m.lat.toFixed(6)}`;
      const g = groups.get(key);
      if (g) g.markers.push(m);
      else groups.set(key, { lon: m.lon, lat: m.lat, markers: [m] });
    }

    return Array.from(groups.values());
  }, [markers]);

  useEffect(() => {
    if (!autoFocusToMarkers) return;
    if (didAutoFocusRef.current) return;
    const pts = (markers ?? []).filter((m) => Number.isFinite(m.lon) && Number.isFinite(m.lat));
    if (pts.length === 0) return;

    didAutoFocusRef.current = true;
    animStoppedRef.current = false;

    // Compute a center close to all markers (roughly Europe in this dataset).
    const meanLat =
      pts.reduce((acc, m) => acc + m.lat, 0) / Math.max(1, pts.length);

    // Circular mean for longitude to avoid wrap issues.
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const deg = (r: number) => (r * 180) / Math.PI;
    const x = pts.reduce((acc, m) => acc + Math.cos(rad(m.lon)), 0) / pts.length;
    const y = pts.reduce((acc, m) => acc + Math.sin(rad(m.lon)), 0) / pts.length;
    const meanLon = deg(Math.atan2(y, x));

    const targetRotate: [number, number, number] = [-meanLon, -meanLat, 0];

    // Find zoom so that all markers fit with padding.
    const baseScale = Math.min(width, height) * 0.42;
    const centerProj = geoOrthographic()
      .rotate(targetRotate)
      .scale(baseScale)
      .translate([width / 2, height / 2])
      .clipAngle(90);

    const projected = pts
      .map((m) => centerProj([m.lon, m.lat]) as [number, number] | null)
      .filter(Boolean) as [number, number][];

    const cx = width / 2;
    const cy = height / 2;
    const maxDist = projected.reduce((acc, [px, py]) => {
      const d = Math.hypot(px - cx, py - cy);
      return Math.max(acc, d);
    }, 0);

    const radius = Math.min(width, height) * 0.42;
    const padding = 0.84; // "kurz über allen locations"
    const fitZoomRaw = maxDist > 0 ? (radius * padding) / maxDist : zoom;
    const fitZoom = Math.max(0.9, Math.min(14, fitZoomRaw));

    // Animate from current (Europe) to target (fit all markers).
    const startRotate = rotate;
    const startZoom = zoom;
    const endRotate = targetRotate;
    const endZoom = fitZoom;

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const durationMs = 1400;
    const start = performance.now();

    const tick = (now: number) => {
      if (animStoppedRef.current) return;
      const t = Math.min(1, (now - start) / durationMs);
      const e = easeOutCubic(t);

      const lerp = (a: number, b: number) => a + (b - a) * e;
      const r0: [number, number, number] = [
        lerp(startRotate[0], endRotate[0]),
        lerp(startRotate[1], endRotate[1]),
        0,
      ];
      setRotate(r0);
      setZoom(lerp(startZoom, endZoom));

      if (t < 1) animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocusToMarkers, height, markers, width]);

  // Coalesce frequent rotation/zoom updates into a single state change per
  // animation frame to prevent re-rendering all country paths on every
  // pointermove/wheel event (which causes visible flicker on slower devices).
  const pendingRotateRef = useRef<[number, number, number] | null>(null);
  const pendingZoomRef = useRef<number | null>(null);
  const rafScheduledRef = useRef(false);

  const scheduleFrame = () => {
    if (rafScheduledRef.current) return;
    rafScheduledRef.current = true;
    requestAnimationFrame(() => {
      rafScheduledRef.current = false;
      if (pendingRotateRef.current) {
        setRotate(pendingRotateRef.current);
        pendingRotateRef.current = null;
      }
      if (pendingZoomRef.current !== null) {
        setZoom(pendingZoomRef.current);
        pendingZoomRef.current = null;
      }
    });
  };

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    animStoppedRef.current = true;
    (e.currentTarget as any).setPointerCapture?.(e.pointerId);
    setDrag({ active: true, startX: e.clientX, startY: e.clientY, startRotate: rotate });
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    // Sensitivity: degrees per pixel
    const k = 0.18;
    const lambda = drag.startRotate[0] + dx * k; // longitude
    const phi = drag.startRotate[1] - dy * k; // latitude

    // Wrap longitude endlessly, clamp latitude to avoid flipping too hard
    const wrappedLambda = ((((lambda + 180) % 360) + 360) % 360) - 180;
    const clampedPhi = Math.max(-89.9, Math.min(89.9, phi));

    pendingRotateRef.current = [wrappedLambda, clampedPhi, 0];
    scheduleFrame();
  }

  function onPointerUp(e: React.PointerEvent<SVGSVGElement>) {
    (e.currentTarget as any).releasePointerCapture?.(e.pointerId);
    setDrag((d) => ({ ...d, active: false }));
  }

  function onWheel(e: React.WheelEvent<SVGSVGElement | HTMLDivElement>) {
    animStoppedRef.current = true;
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY;
    const currentZoom = pendingZoomRef.current ?? zoom;
    const next = delta > 0 ? currentZoom / 1.08 : currentZoom * 1.08;
    pendingZoomRef.current = Math.max(0.9, Math.min(14, next));
    scheduleFrame();
  }

  function addMarkerFromSvgPoint(x: number, y: number) {
    // Rebuild a matching projection for inversion.
    const baseScale = Math.min(width, height) * 0.42;
    const projection = geoOrthographic()
      .rotate(rotate)
      .scale(baseScale * zoom)
      .translate([width / 2, height / 2])
      .clipAngle(90);

    const lonLat = projection.invert?.([x, y]) as [number, number] | undefined;
    if (!lonLat) return;

    const [lon, lat] = lonLat;
    const next: MapMarker = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      lon,
      lat,
      kind: "dns",
    };

    const updated = [...(markers ?? []), next];
    if (controlledMarkers) onMarkersChange?.(updated);
    else setLocalMarkers(updated);
  }

  function onMapClick(e: React.MouseEvent<SVGSVGElement>) {
    if (!enableAddMarkerOnClick) return;
    // Don't add while dragging
    if (drag.active) return;

    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const sx = (e.clientX - rect.left) / rect.width;
    const sy = (e.clientY - rect.top) / rect.height;
    const x = vb.x + sx * vb.width;
    const y = vb.y + sy * vb.height;
    addMarkerFromSvgPoint(x, y);
  }

  function isVisibleOnFrontHemisphere(lon: number, lat: number) {
    if (!projectionCenter) return true;
    const d = geoDistance([lon, lat], projectionCenter);
    return d <= Math.PI / 2;
  }

  if (geoError) {
    return (
      <div className={`w-full ${className}`}>
        <div className="text-red-300 text-sm py-6">{geoError}</div>
      </div>
    );
  }

  if (geoFeatures === null) {
    return (
      <div className={`w-full ${className}`}>
        <div className="text-muted text-sm py-14 text-center rounded border border-border border-dashed bg-black/20">
          Karte wird geladen…
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="text-xs text-gray-300">
          {hoverName ? (
            <span className="text-accent">{hoverName}</span>
          ) : (
            <span className="text-muted">Drag to rotate, scroll to zoom</span>
          )}
        </div>
      </div>

      <div
        className="relative"
        onMouseLeave={() => {
          setHoveredGroup(null);
        }}
      >
        <div
        className="w-full h-96 md:h-[28rem] rounded-lg overflow-hidden border border-border bg-slate-900 overscroll-contain"
        onWheel={onWheel}
        onWheelCapture={onWheel}
      >
        <svg
          viewBox={viewBox}
          className="w-full h-full"
          role="img"
          aria-label="Interaktiver Globus mit Ländergrenzen"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClick={onMapClick}
          style={{ touchAction: "none", cursor: drag.active ? "grabbing" : "grab" }}
        >
          <rect x="0" y="0" width="100%" height="100%" fill="#1f2937" />
          <g>
            {/* Sphere (globe) */}
            {spherePath && (
              <path
                d={spherePath}
                fill="rgba(148,163,184,0.08)"
                stroke="rgba(148,163,184,0.22)"
                strokeWidth={1}
              />
            )}

            {/* Graticule */}
            {graticulePath && (
              <path
                d={graticulePath}
                fill="none"
                stroke="rgba(148,163,184,0.08)"
                strokeWidth={0.7}
              />
            )}

            {/* Countries (split per polygon so e.g. overseas territories
                are classified independently of their mainland). */}
            {polygonPaths.map((p) => {
              const kind = polygonKinds.get(p.id);

              let fill = "#000000";
              let stroke = "rgba(255,255,255,0.10)";
              let strokeWidth = 0.5;
              if (kind === "highlighted") {
                fill = "rgba(0,255,136,0.18)";
                stroke = "rgba(0,255,136,0.55)";
                strokeWidth = 0.8;
              } else if (kind === "goodNeighbor") {
                fill = "rgba(250,204,21,0.16)";
                stroke = "rgba(250,204,21,0.5)";
                strokeWidth = 0.7;
              }

              return (
                <path
                  key={p.id}
                  d={p.d}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  onMouseEnter={() => setHoverName(p.name)}
                  onMouseLeave={() => setHoverName(null)}
                />
              );
            })}

            {/* Connectivity radius outlines are intentionally hidden – the
                yellow country fills already convey reachable regions. */}

            {/* Markers */}
            {groupedMarkers
              .filter((g) => isVisibleOnFrontHemisphere(g.lon, g.lat))
              .map((g) => {
                const pt = project(g.lon, g.lat);
                if (!pt) return null;
                const [x, y] = pt;
                const hasServer = g.markers.some((m) => m.kind === "server");
                const hasDns = g.markers.some((m) => m.kind === "dns");
                const topKind: MapMarker["kind"] = hasServer ? "server" : "dns";
                return (
                  <g
                    key={`${g.lon}:${g.lat}`}
                    transform={`translate(${x},${y})`}
                    className="group"
                    onMouseEnter={() => {
                      const label =
                        g.markers.length === 1
                          ? g.markers[0]?.label
                          : g.markers[0]?.location?.city ??
                            g.markers[0]?.label;
                      if (label) setHoverName(label);
                      setHoveredGroup({ markers: g.markers, x, y });
                    }}
                    onMouseLeave={() => {
                      setHoverName(null);
                      setHoveredGroup(null);
                    }}
                  >
                    {/* Stacking: blau (server) immer vorne, grün (dns) versetzt dahinter */}
                    {hasServer && hasDns && (
                      <g transform="translate(-4,2)" opacity={0.85}>
                        <MarkerPin kind="dns" />
                      </g>
                    )}
                    <MarkerPin kind={topKind} count={g.markers.length} />
                  </g>
                );
              })}
          </g>
        </svg>
      </div>

        {hoveredGroup && (
          <div
            className="absolute z-20 pointer-events-none"
            style={{
              left: `${(hoveredGroup.x / width) * 100}%`,
              top: `${(hoveredGroup.y / height) * 100}%`,
              transform: "translate(-50%, calc(-100% - 12px))",
            }}
          >
            <div className="flex gap-2">
              {hoveredGroup.markers.map((m) => (
                <div
                  key={m.id}
                  className="w-[18rem] rounded border border-border bg-black/95 p-2 text-xs text-gray-200 shadow-lg"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-mono truncate">
                      {m.hostname ?? m.label ?? "Marker"}
                    </div>
                    <div
                      className={`text-[11px] tracking-widest ${
                        m.kind === "dns" ? "text-accent" : "text-blue-300"
                      }`}
                    >
                      {m.kind === "dns" ? "DNS SERVER" : "SERVER"}
                    </div>
                  </div>
                  {m.location && (
                    <div className="mt-1 text-gray-300">
                      {[m.location.city, m.location.region, m.location.country]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  )}
                  <div className="mt-1 text-muted font-mono">
                    lat {m.lat.toFixed(6)} | lon {m.lon.toFixed(6)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MarkerPin({
  kind,
  count = 1,
}: {
  kind: MapMarker["kind"];
  count?: number;
}) {
  // Tip is at (0, 0)
  // A simple teardrop pin with inner dot, in accent green.
  const fill = kind === "dns" ? "var(--accent)" : "#60a5fa"; // tailwind blue-400-ish
  return (
    <g transform="translate(0,0) scale(1.45)">
      <path
        d="M0 0 C -6 -8 -6 -18 0 -22 C 6 -18 6 -8 0 0 Z"
        fill={fill}
        opacity={0.9}
      />
      <circle cx="0" cy="-14" r="2.6" fill="#0a0a0a" opacity={0.85} />
      <circle cx="0" cy="-14" r="1.5" fill={fill} opacity={0.95} />
      {count > 1 && (
        <g transform="translate(8,-22) scale(0.9)">
          <circle cx="0" cy="0" r="6.5" fill="#0a0a0a" opacity={0.92} />
          <circle
            cx="0"
            cy="0"
            r="6.5"
            fill="transparent"
            stroke={fill}
            strokeWidth={1.6}
            opacity={0.95}
          />
          <text
            x="0"
            y="3.2"
            textAnchor="middle"
            fontSize="8.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            fill={fill}
          >
            {count}
          </text>
        </g>
      )}
    </g>
  );
}

