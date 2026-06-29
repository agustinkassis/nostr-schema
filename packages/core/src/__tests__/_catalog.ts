import type { SchemaEntity } from "../types.js";
import meta from "../../../../spec/nostr-schema.meta.json";

// Vite/Vitest glob — loads every catalog entity at test time.
const mods = import.meta.glob("../../../../schemas/**/*.json", {
  eager: true,
  import: "default",
});

export const META = meta as object;

export const CATALOG_FILES: Record<string, SchemaEntity> = Object.fromEntries(
  Object.entries(mods)
    .filter(([p]) => !p.endsWith("/index.json"))
    .map(([p, v]) => [p, v as SchemaEntity]),
);

export const CATALOG: SchemaEntity[] = Object.values(CATALOG_FILES);
