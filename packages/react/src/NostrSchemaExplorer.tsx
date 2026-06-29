import { useMemo, useState, type CSSProperties } from "react";
import { Boxes, Github } from "lucide-react";
import { entityId, SchemaRegistry, type SchemaEntity } from "@nostr-schema/core";
import { CATALOG } from "./registry.js";
import StructureCanvas from "./StructureCanvas.js";
import DataPanel from "./DataPanel.js";
import { cn } from "./cn.js";

export interface NostrSchemaExplorerProps {
  /** Entities to render. Defaults to the bundled core catalog (~23 across 10 NIPs). */
  entities?: SchemaEntity[];
  /** Default relay the live browser queries. */
  relay?: string;
  /** Show the top bar with counts and a GitHub link. */
  showHeader?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * A complete, schema-driven Nostr explorer: a draggable/zoomable UML graph of
 * event kinds and their relationships, plus a live event browser that follows
 * those relationships against a relay.
 *
 * Drop it anywhere — just import the stylesheet once:
 * `import "@nostr-schema/react/styles.css"`.
 */
export function NostrSchemaExplorer({
  entities = CATALOG,
  relay,
  showHeader = true,
  className,
  style,
}: NostrSchemaExplorerProps) {
  const [selected, setSelected] = useState<string | null>(null);

  const registry = useMemo(() => new SchemaRegistry(entities), [entities]);
  const byId = useMemo(() => new Map(entities.map((e) => [entityId(e), e])), [entities]);
  const nips = useMemo(() => new Set(entities.map((e) => e.nip).filter(Boolean)).size, [entities]);

  const selectedEntity = selected ? (byId.get(selected) ?? null) : null;

  return (
    <div className={cn("nostr-schema-explorer flex h-full w-full min-h-[480px] flex-col", className)} style={style}>
      {showHeader && (
        <header className="shrink-0 flex items-center gap-3 px-5 py-3 border-b border-border bg-background-elevated/60 backdrop-blur">
          <Boxes className="h-5 w-5 text-nostr" />
          <div>
            <h1 className="font-bold text-lg leading-none">nostr-schema</h1>
            <p className="text-[11px] text-foreground-subtle leading-none mt-1">
              {entities.length} entities · {nips} NIPs · drag to pan, scroll to zoom, click a kind to browse
            </p>
          </div>
          <a
            href="https://github.com/agustinkassis/nostr-schema"
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border hover:bg-white/[0.06] text-xs font-semibold text-foreground-muted"
          >
            <Github className="h-3.5 w-3.5" />
            GitHub
          </a>
        </header>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_460px]">
        <div className="relative min-h-0 border-b lg:border-b-0 lg:border-r border-border">
          <StructureCanvas entities={entities} selected={selected} onSelect={setSelected} />
        </div>
        <aside className="min-h-0 overflow-hidden bg-background-card/30">
          <DataPanel entity={selectedEntity} registry={registry} relay={relay} />
        </aside>
      </div>
    </div>
  );
}

export default NostrSchemaExplorer;
