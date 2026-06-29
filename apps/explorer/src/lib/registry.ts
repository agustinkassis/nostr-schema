import { SchemaRegistry, type SchemaEntity } from "@nostr-schema/core";

export type SchemaAccent =
  | "bitcoin"
  | "nostr"
  | "cyan"
  | "lightning"
  | "success"
  | "danger"
  | "foreground";

// Load every catalog entity from the repo's schemas/ folder at build time.
const mods = import.meta.glob("../../../../schemas/**/*.json", {
  eager: true,
  import: "default",
});

export const CATALOG: SchemaEntity[] = Object.entries(mods)
  .filter(([p]) => !p.endsWith("/index.json"))
  .map(([, v]) => v as SchemaEntity)
  .sort((a, b) => (a.kind ?? 0) - (b.kind ?? 0));

export const registry = new SchemaRegistry(CATALOG);

/** Accent colour for an entity, derived from its storage class. */
export function accentFor(e: SchemaEntity): SchemaAccent {
  if (e.encrypted) return "danger";
  switch (e.identity) {
    case "addressable":
      return "nostr";
    case "replaceable":
      return "cyan";
    case "regular":
      return "bitcoin";
    case "ephemeral":
      return "lightning";
    default:
      return "foreground";
  }
}
