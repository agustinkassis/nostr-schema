import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, Database, Loader2, RefreshCw, Search } from "lucide-react";
import {
  edgeToFilter,
  entityId,
  valuesFor,
  type NostrEvent,
  type RelayFilter,
  type SchemaEntity,
  type SchemaRegistry,
  type SchemaRelation,
} from "@nostr-schema/core";
import { cn } from "./cn.js";

const DEFAULT_RELAY = "wss://relay.damus.io";

async function fetchEvents(relay: string, filters: RelayFilter[], timeoutMs = 3500): Promise<NostrEvent[]> {
  const { SimplePool } = await import("nostr-tools/pool");
  const pool = new SimplePool();
  const seen = new Map<string, NostrEvent>();
  const closers = filters.map((f) =>
    pool.subscribe([relay], f as Parameters<typeof pool.subscribe>[1], {
      onevent: (ev: NostrEvent) => seen.set(ev.id, ev),
    }),
  );
  await new Promise((r) => setTimeout(r, timeoutMs));
  closers.forEach((c) => c.close());
  try {
    pool.close([relay]);
  } catch {
    /* noop */
  }
  return [...seen.values()].sort((a, b) => b.created_at - a.created_at);
}

export default function DataPanel({
  entity,
  registry,
  relay: initialRelay = DEFAULT_RELAY,
}: {
  entity: SchemaEntity | null;
  registry: SchemaRegistry;
  relay?: string;
}) {
  const [relay, setRelay] = useState(initialRelay);
  const [events, setEvents] = useState<NostrEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [traversal, setTraversal] = useState<{ relation: string; events: NostrEvent[]; loading: boolean } | null>(null);

  const selectFilter = useMemo<RelayFilter | null>(() => {
    if (!entity || entity.kind == null) return null;
    const base = (entity.select ?? { kinds: [entity.kind] }) as RelayFilter;
    return { ...base, limit: 40 };
  }, [entity]);

  const load = useCallback(async () => {
    if (!entity || !selectFilter) return;
    setLoading(true);
    setEvents([]);
    setOpenId(null);
    setTraversal(null);
    try {
      setEvents(await fetchEvents(relay, [selectFilter]));
    } finally {
      setLoading(false);
    }
  }, [entity, selectFilter, relay]);

  useEffect(() => {
    setEvents([]);
    setOpenId(null);
    setTraversal(null);
  }, [entity]);

  const follow = useCallback(
    async (ev: NostrEvent, relation: SchemaRelation) => {
      if (!entity) return;
      setTraversal({ relation: relation.name, events: [], loading: true });
      const filters = edgeToFilter(registry, entity, relation, ev);
      const found = filters.length ? await fetchEvents(relay, filters) : [];
      setTraversal({ relation: relation.name, events: found, loading: false });
    },
    [entity, relay, registry],
  );

  if (!entity) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-center">
        <p className="text-sm text-foreground-subtle">Select an entity in the graph to browse its events.</p>
      </div>
    );
  }

  const columns = entity.fields.filter((f) => f.from && f.from !== "id").slice(0, 3);

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-nostr" />
          <h2 className="font-bold text-sm">{entity.label ?? entity.name}</h2>
          <span className="px-1.5 py-0.5 rounded border border-border text-[9px] font-mono text-foreground-subtle">
            {entity.kind != null ? `kind:${entity.kind}` : entity.identity}
          </span>
          <span className="ml-auto text-[10px] font-mono text-foreground-subtle">{entityId(entity)}</span>
        </div>
        {entity.description && <p className="mt-1 text-[11px] text-foreground-subtle">{entity.description}</p>}
        <div className="mt-2 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-subtle" />
            <input
              value={relay}
              onChange={(e) => setRelay(e.target.value)}
              spellCheck={false}
              className="w-full pl-7 pr-2 py-1.5 rounded-lg bg-white/[0.03] border border-border focus:border-bitcoin/50 text-xs font-mono"
            />
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading || entity.kind == null}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-bitcoin/40 bg-bitcoin/10 hover:bg-bitcoin/15 text-bitcoin text-xs font-semibold disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Query
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {events.length === 0 ? (
          <div className="p-10 text-center text-sm text-foreground-subtle">
            {loading ? (
              <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Querying {relay}…</span>
            ) : entity.kind == null ? (
              "Virtual entity — not stored on relays."
            ) : (
              <span className="inline-flex items-center gap-2"><Database className="h-4 w-4" /> Press Query to fetch events.</span>
            )}
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="text-[9px] font-mono uppercase tracking-wider text-foreground-subtle bg-white/[0.02]">
                <th className="w-5" />
                {columns.map((c) => <th key={c.name} className="px-3 py-2">{c.name}</th>)}
                <th className="px-3 py-2">author</th>
                <th className="px-3 py-2">created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.map((ev) => {
                const open = openId === ev.id;
                return (
                  <EventRow
                    key={ev.id}
                    ev={ev}
                    entity={entity}
                    columns={columns}
                    open={open}
                    onToggle={() => { setOpenId(open ? null : ev.id); setTraversal(null); }}
                    onFollow={(r) => follow(ev, r)}
                    traversal={open ? traversal : null}
                  />
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function EventRow({
  ev,
  entity,
  columns,
  open,
  onToggle,
  onFollow,
  traversal,
}: {
  ev: NostrEvent;
  entity: SchemaEntity;
  columns: SchemaEntity["fields"];
  open: boolean;
  onToggle: () => void;
  onFollow: (r: SchemaRelation) => void;
  traversal: { relation: string; events: NostrEvent[]; loading: boolean } | null;
}) {
  const colSpan = columns.length + 3;
  let pretty = ev.content;
  try {
    pretty = JSON.stringify(JSON.parse(ev.content), null, 2);
  } catch {
    /* raw */
  }
  return (
    <>
      <tr onClick={onToggle} className={cn("cursor-pointer hover:bg-white/[0.03]", open && "bg-white/[0.03]")}>
        <td className="pl-2 text-foreground-subtle">
          <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-90")} />
        </td>
        {columns.map((c) => (
          <td key={c.name} className="px-3 py-2 text-[11px] max-w-[12rem] truncate">
            {(c.from ? valuesFor(ev, c.from) : []).join(", ") || <span className="text-foreground-subtle">—</span>}
          </td>
        ))}
        <td className="px-3 py-2 text-[11px] font-mono text-foreground-subtle">{ev.pubkey.slice(0, 8)}…</td>
        <td className="px-3 py-2 text-[11px] font-mono text-foreground-subtle whitespace-nowrap">
          {new Date(ev.created_at * 1000).toLocaleString()}
        </td>
      </tr>
      {open && (
        <tr className="bg-background-elevated/40">
          <td colSpan={colSpan} className="px-4 py-3">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h5 className="text-[10px] font-mono uppercase tracking-widest text-foreground-subtle mb-1.5">tags</h5>
                <div className="rounded-lg border border-border bg-background/60 p-2 font-mono text-[10px] max-h-48 overflow-auto">
                  {ev.tags.map((t, i) => (
                    <div key={i} className="break-all text-nostr">[{t.map((x) => `"${x}"`).join(", ")}]</div>
                  ))}
                </div>
                {entity.relations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {entity.relations.map((r) => (
                      <button
                        key={r.name}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onFollow(r); }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-cyan/40 bg-cyan/10 hover:bg-cyan/15 text-cyan text-[10px] font-semibold"
                      >
                        follow {r.name} →
                      </button>
                    ))}
                  </div>
                )}
                {traversal && (
                  <div className="mt-2 rounded-lg border border-border bg-background/60 p-2">
                    <div className="text-[10px] font-mono text-foreground-subtle mb-1">
                      {traversal.loading ? "resolving…" : `${traversal.relation}: ${traversal.events.length} event(s)`}
                    </div>
                    {traversal.events.slice(0, 8).map((re) => (
                      <div key={re.id} className="text-[10px] font-mono truncate">
                        <span className="text-foreground-subtle">kind:{re.kind}</span> {re.pubkey.slice(0, 8)}… {re.id.slice(0, 10)}…
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h5 className="text-[10px] font-mono uppercase tracking-widest text-foreground-subtle mb-1.5">content</h5>
                <pre className="rounded-lg border border-border bg-background/60 p-2 font-mono text-[10px] max-h-48 overflow-auto whitespace-pre-wrap break-all">{pretty || "(empty)"}</pre>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
