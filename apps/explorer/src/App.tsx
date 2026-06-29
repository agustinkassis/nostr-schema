import { useMemo, useState } from "react";
import { Boxes, Github } from "lucide-react";
import { entityId } from "@nostr-schema/core";
import { CATALOG } from "./lib/registry";
import StructureCanvas from "./components/StructureCanvas";
import DataPanel from "./components/DataPanel";

export default function App() {
  const [selected, setSelected] = useState<string | null>(null);

  const byId = useMemo(() => {
    const m = new Map(CATALOG.map((e) => [entityId(e), e]));
    return m;
  }, []);

  const selectedEntity = selected ? (byId.get(selected) ?? null) : null;
  const nips = useMemo(() => new Set(CATALOG.map((e) => e.nip).filter(Boolean)).size, []);

  return (
    <div className="h-full flex flex-col">
      <header className="shrink-0 flex items-center gap-3 px-5 py-3 border-b border-border bg-background-elevated/60 backdrop-blur">
        <Boxes className="h-5 w-5 text-nostr" />
        <div>
          <h1 className="font-bold text-lg leading-none">nostr-schema</h1>
          <p className="text-[11px] text-foreground-subtle leading-none mt-1">
            {CATALOG.length} entities · {nips} NIPs · drag to pan, scroll to zoom, click a kind to browse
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

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_460px]">
        <div className="relative min-h-0 border-b lg:border-b-0 lg:border-r border-border">
          <StructureCanvas entities={CATALOG} selected={selected} onSelect={setSelected} />
        </div>
        <aside className="min-h-0 overflow-hidden bg-background-card/30">
          <DataPanel entity={selectedEntity} />
        </aside>
      </div>
    </div>
  );
}
