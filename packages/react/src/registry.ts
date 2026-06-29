import { SchemaRegistry, type SchemaEntity } from "@nostr-schema/core";
import { CATALOG } from "./catalog.generated.js";

export { CATALOG };

/** Registry pre-loaded with the bundled core catalog. */
export const defaultRegistry = new SchemaRegistry(CATALOG);

export type SchemaAccent =
  | "bitcoin"
  | "nostr"
  | "cyan"
  | "lightning"
  | "success"
  | "danger"
  | "foreground";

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
