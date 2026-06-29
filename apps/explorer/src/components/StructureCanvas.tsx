import type * as React from "react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { entityId, type SchemaEntity } from "@nostr-schema/core";
import { accentFor, type SchemaAccent } from "../lib/registry";
import { cn } from "../lib/cn";

const ACCENT: Record<SchemaAccent, { border: string; bg: string; dot: string; stroke: string; text: string }> = {
  bitcoin: { border: "border-bitcoin/50", bg: "bg-bitcoin/[0.08]", dot: "bg-bitcoin", stroke: "#f7931a", text: "text-bitcoin" },
  nostr: { border: "border-nostr/50", bg: "bg-nostr/[0.08]", dot: "bg-nostr", stroke: "#a855f7", text: "text-nostr" },
  cyan: { border: "border-cyan/50", bg: "bg-cyan/[0.08]", dot: "bg-cyan", stroke: "#22d3ee", text: "text-cyan" },
  lightning: { border: "border-lightning/50", bg: "bg-lightning/[0.08]", dot: "bg-lightning", stroke: "#ffd700", text: "text-lightning" },
  success: { border: "border-success/50", bg: "bg-success/[0.08]", dot: "bg-success", stroke: "#22c55e", text: "text-success" },
  danger: { border: "border-danger/50", bg: "bg-danger/[0.08]", dot: "bg-danger", stroke: "#ef4444", text: "text-danger" },
  foreground: { border: "border-border-strong", bg: "bg-white/[0.05]", dot: "bg-foreground-muted", stroke: "#a1a1aa", text: "text-foreground-muted" },
};

const NODE_W = 240;
const FALLBACK_H = 200;

type Pos = { x: number; y: number };
type Size = { w: number; h: number };

function initialPositions(entities: SchemaEntity[]): Record<string, Pos> {
  const byNip = new Map<number, SchemaEntity[]>();
  for (const e of entities) {
    const k = e.nip ?? 0;
    byNip.set(k, [...(byNip.get(k) ?? []), e]);
  }
  const pos: Record<string, Pos> = {};
  [...byNip.keys()].sort((a, b) => a - b).forEach((nip, col) => {
    (byNip.get(nip) ?? []).forEach((e, row) => {
      pos[entityId(e)] = { x: 40 + col * (NODE_W + 90), y: 40 + row * 250 };
    });
  });
  return pos;
}

export default function StructureCanvas({
  entities,
  selected,
  onSelect,
}: {
  entities: SchemaEntity[];
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [positions, setPositions] = useState<Record<string, Pos>>(() => initialPositions(entities));
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  const [pan, setPan] = useState<Pos>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.8);
  const [hovered, setHovered] = useState<string | null>(null);

  const byId = useMemo(() => {
    const m = new Map<string, SchemaEntity>();
    for (const e of entities) m.set(entityId(e), e);
    return m;
  }, [entities]);

  const focus = hovered ?? selected;

  const related = useMemo(() => {
    const set = new Set<string>();
    if (!focus) return set;
    byId.get(focus)?.relations.forEach((r) => set.add(r.target));
    for (const e of entities) {
      const id = entityId(e);
      if (id === focus) continue;
      if (e.relations.some((r) => r.target === focus)) set.add(id);
    }
    return set;
  }, [focus, byId, entities]);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const dragRef = useRef<
    | { kind: "node"; id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean }
    | { kind: "pan"; sx: number; sy: number; ox: number; oy: number; moved: boolean }
    | null
  >(null);

  useEffect(() => void (zoomRef.current = zoom), [zoom]);
  useEffect(() => void (panRef.current = pan), [pan]);

  useLayoutEffect(() => {
    const next: Record<string, Size> = {};
    let changed = false;
    for (const e of entities) {
      const id = entityId(e);
      const el = nodeRefs.current.get(id);
      if (!el) continue;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      next[id] = { w, h };
      if (!sizes[id] || sizes[id].w !== w || sizes[id].h !== h) changed = true;
    }
    if (changed) setSizes((p) => ({ ...p, ...next }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entities, positions]);

  const onMove = useCallback((e: PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) d.moved = true;
    if (d.kind === "node") {
      const z = zoomRef.current;
      setPositions((p) => ({ ...p, [d.id]: { x: d.ox + dx / z, y: d.oy + dy / z } }));
    } else {
      setPan({ x: d.ox + dx, y: d.oy + dy });
    }
  }, []);

  const onUp = useCallback(() => {
    const d = dragRef.current;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (d && !d.moved) onSelect(d.kind === "node" ? (selected === d.id ? null : d.id) : null);
    dragRef.current = null;
  }, [onMove, onSelect, selected]);

  useEffect(() => {
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [onMove, onUp]);

  const startNodeDrag = useCallback(
    (e: React.PointerEvent, id: string) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const p = positions[id] ?? { x: 0, y: 0 };
      dragRef.current = { kind: "node", id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, moved: false };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [positions, onMove, onUp],
  );

  const startPan = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      dragRef.current = { kind: "pan", sx: e.clientX, sy: e.clientY, ox: panRef.current.x, oy: panRef.current.y, moved: false };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [onMove, onUp],
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const z = zoomRef.current;
      const nz = Math.min(2, Math.max(0.25, z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
      const p = panRef.current;
      setPan({ x: cx - (cx - p.x) * (nz / z), y: cy - (cy - p.y) * (nz / z) });
      setZoom(nz);
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, []);

  const zoomBy = useCallback((factor: number) => {
    const el = viewportRef.current;
    const z = zoomRef.current;
    const nz = Math.min(2, Math.max(0.25, z * factor));
    if (el) {
      const rect = el.getBoundingClientRect();
      const p = panRef.current;
      setPan({ x: rect.width / 2 - (rect.width / 2 - p.x) * (nz / z), y: rect.height / 2 - (rect.height / 2 - p.y) * (nz / z) });
    }
    setZoom(nz);
  }, []);

  const reset = useCallback(() => {
    setPositions(initialPositions(entities));
    setPan({ x: 0, y: 0 });
    setZoom(0.8);
  }, [entities]);

  const edges = useMemo(() => {
    const out: { d: string; stroke: string; active: boolean }[] = [];
    const seen = new Set<string>();
    for (const e of entities) {
      const fromId = entityId(e);
      for (const r of e.relations) {
        if (!byId.has(r.target)) continue;
        const key = [fromId, r.target].sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        const fp = positions[fromId];
        const tp = positions[r.target];
        if (!fp || !tp) continue;
        const fs = sizes[fromId] ?? { w: NODE_W, h: FALLBACK_H };
        const ts = sizes[r.target] ?? { w: NODE_W, h: FALLBACK_H };
        const fcx = fp.x + fs.w / 2;
        const fcy = fp.y + fs.h / 2;
        const tcx = tp.x + ts.w / 2;
        const tcy = tp.y + ts.h / 2;
        let path: string;
        if (Math.abs(tcx - fcx) < (fs.w + ts.w) / 2) {
          const vdir = tcy >= fcy ? 1 : -1;
          const ax = fcx;
          const ay = vdir > 0 ? fp.y + fs.h : fp.y;
          const bx = tcx;
          const by = vdir > 0 ? tp.y : tp.y + ts.h;
          const dy = Math.max(40, Math.abs(by - ay) / 2);
          path = `M ${ax} ${ay} C ${ax} ${ay + vdir * dy}, ${bx} ${by - vdir * dy}, ${bx} ${by}`;
        } else {
          const dir = tcx >= fcx ? 1 : -1;
          const ax = dir > 0 ? fp.x + fs.w : fp.x;
          const ay = fcy;
          const bx = dir > 0 ? tp.x : tp.x + ts.w;
          const by = tcy;
          const dx = Math.max(40, Math.abs(bx - ax) / 2);
          path = `M ${ax} ${ay} C ${ax + dir * dx} ${ay}, ${bx - dir * dx} ${by}, ${bx} ${by}`;
        }
        const active = focus === fromId || focus === r.target;
        out.push({ d: path, stroke: ACCENT[accentFor(e)].stroke, active });
      }
    }
    return out.sort((a, b) => Number(a.active) - Number(b.active));
  }, [entities, positions, sizes, focus, byId]);

  return (
    <div
      ref={viewportRef}
      onPointerDown={startPan}
      className="relative h-full w-full overflow-hidden cursor-grab active:cursor-grabbing select-none [background-image:radial-gradient(circle,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:24px_24px]"
    >
      <div className="absolute right-3 top-3 z-30 flex flex-col gap-1">
        <CanvasBtn onClick={() => zoomBy(1.2)} title="Zoom in"><Plus className="h-4 w-4" /></CanvasBtn>
        <CanvasBtn onClick={() => zoomBy(1 / 1.2)} title="Zoom out"><Minus className="h-4 w-4" /></CanvasBtn>
        <CanvasBtn onClick={reset} title="Reset"><Maximize2 className="h-4 w-4" /></CanvasBtn>
        <span className="mt-1 text-center text-[9px] font-mono text-foreground-subtle tabular-nums">{Math.round(zoom * 100)}%</span>
      </div>

      <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
        <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={6000} height={4000} aria-hidden>
          {edges.map((e, i) => (
            <path key={i} d={e.d} fill="none" stroke={e.stroke} strokeWidth={e.active ? 2 : 1.25} strokeOpacity={focus ? (e.active ? 0.9 : 0.12) : 0.4} strokeDasharray={e.active ? undefined : "5 4"} />
          ))}
        </svg>

        {entities.map((entity) => {
          const id = entityId(entity);
          const pos = positions[id] ?? { x: 0, y: 0 };
          const isFocus = focus === id;
          const dimmed = focus != null && !isFocus && !related.has(id);
          return (
            <div
              key={id}
              ref={(el) => {
                if (el) nodeRefs.current.set(id, el);
                else nodeRefs.current.delete(id);
              }}
              className="absolute"
              style={{ left: pos.x, top: pos.y, width: NODE_W }}
            >
              <Node
                entity={entity}
                selected={selected === id}
                isFocus={isFocus}
                dimmed={dimmed}
                onHeaderPointerDown={(e) => startNodeDrag(e, id)}
                onHover={(v) => setHovered(v ? id : null)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CanvasBtn({ children, onClick, title }: { children: React.ReactNode; onClick: () => void; title: string }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background-card/80 backdrop-blur text-foreground-muted hover:text-foreground hover:bg-white/[0.08] transition-colors"
    >
      {children}
    </button>
  );
}

function Node({
  entity,
  selected,
  isFocus,
  dimmed,
  onHeaderPointerDown,
  onHover,
}: {
  entity: SchemaEntity;
  selected: boolean;
  isFocus: boolean;
  dimmed: boolean;
  onHeaderPointerDown: (e: React.PointerEvent) => void;
  onHover: (v: boolean) => void;
}) {
  const a = ACCENT[accentFor(entity)];
  return (
    <div
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={cn(
        "rounded-xl border bg-background-card/95 backdrop-blur-sm overflow-hidden transition-[opacity,box-shadow] duration-150 shadow-xl",
        selected || isFocus ? a.border : "border-border",
        dimmed && "opacity-30",
      )}
      style={selected ? { boxShadow: `0 0 0 1px ${a.stroke}66, 0 12px 36px -14px ${a.stroke}88` } : undefined}
    >
      <div onPointerDown={onHeaderPointerDown} className={cn("px-3 py-2 border-b border-border cursor-grab active:cursor-grabbing", a.bg)}>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 min-w-0">
            <span className={cn("h-2 w-2 rounded-full shrink-0", a.dot)} />
            <span className="font-bold text-sm truncate">{entity.label ?? entity.name}</span>
          </span>
          <span className={cn("shrink-0 px-1.5 py-0.5 rounded border text-[9px] font-mono", entity.kind != null ? cn(a.border, a.text) : "border-border text-foreground-subtle")}>
            {entity.kind != null ? `kind:${entity.kind}` : entity.identity}
          </span>
        </div>
        {entity.nip != null && <div className="mt-0.5 text-[9px] font-mono text-foreground-subtle">NIP-{String(entity.nip).padStart(2, "0")}</div>}
      </div>
      <ul className="px-3 py-2 space-y-1">
        {entity.fields.slice(0, 6).map((f) => (
          <li key={f.name} className="flex items-center justify-between gap-2 text-[11px] font-mono">
            <span className={cn("truncate", f.type === "ref" ? "text-cyan" : "text-foreground")}>{f.name}</span>
            <span className="shrink-0 text-foreground-subtle truncate max-w-[55%]">{f.type}</span>
          </li>
        ))}
        {entity.fields.length > 6 && <li className="text-[10px] text-foreground-subtle">+{entity.fields.length - 6} more</li>}
      </ul>
      {entity.relations.length > 0 && (
        <div className="px-3 pb-2.5 pt-1 border-t border-border/60 flex flex-wrap gap-1.5">
          {entity.relations.map((r) => (
            <span key={r.name} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-border bg-white/[0.02] text-[9px] font-mono text-foreground-subtle">
              {r.edge.dir === "in" ? "←" : r.edge.dir === "self" ? "•" : "→"} {r.target.split("/").pop()}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
