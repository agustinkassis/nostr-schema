import type { Identity, NostrEvent, SchemaEntity } from "./types.js";

export interface Coordinate {
  kind: number;
  pubkey: string;
  dTag: string;
}

/** NIP-01 addressable coordinate `kind:pubkey:d`. */
export function coordinate(kind: number, pubkey: string, dTag = ""): string {
  return `${kind}:${pubkey}:${dTag}`;
}

export function parseCoordinate(coord: string): Coordinate | null {
  const idx1 = coord.indexOf(":");
  const idx2 = coord.indexOf(":", idx1 + 1);
  if (idx1 < 0 || idx2 < 0) return null;
  const kind = Number(coord.slice(0, idx1));
  if (!Number.isFinite(kind)) return null;
  const pubkey = coord.slice(idx1 + 1, idx2);
  const dTag = coord.slice(idx2 + 1);
  return { kind, pubkey, dTag };
}

export function dTagOf(ev: Pick<NostrEvent, "tags">): string {
  return ev.tags.find((t) => t[0] === "d")?.[1] ?? "";
}

/**
 * Stable identity of an event under a given storage class — the value other
 * events reference. Addressable → coordinate; replaceable → `kind:pubkey`;
 * regular/ephemeral → event id.
 */
export function eventCoordinate(
  identity: Identity,
  ev: Pick<NostrEvent, "id" | "pubkey" | "kind" | "tags">,
): string {
  if (identity === "addressable") return coordinate(ev.kind, ev.pubkey, dTagOf(ev));
  if (identity === "replaceable") return `${ev.kind}:${ev.pubkey}`;
  return ev.id;
}

export function entityCoordinate(
  entity: Pick<SchemaEntity, "identity">,
  ev: Pick<NostrEvent, "id" | "pubkey" | "kind" | "tags">,
): string {
  return eventCoordinate(entity.identity, ev);
}
