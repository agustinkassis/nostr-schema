import { entityCoordinate, parseCoordinate } from "./coordinate.js";
import type { SchemaRegistry } from "./registry.js";
import type {
  NostrEvent,
  SchemaEntity,
  SchemaRelation,
  Source,
} from "./types.js";

/** NIP-01 relay filter (subset) produced when traversing a relationship. */
export interface RelayFilter {
  kinds?: number[];
  authors?: string[];
  ids?: string[];
  limit?: number;
  [tagFilter: `#${string}`]: string[] | number[] | number | undefined;
}

/** Walk a `content.<path>` (supports `a.b`, `arr[].field`, `map{}`). */
function extractPath(value: unknown, segments: string[]): string[] {
  if (segments.length === 0) {
    if (value == null) return [];
    if (Array.isArray(value)) return value.flatMap((v) => extractPath(v, []));
    if (typeof value === "object") return [];
    return [String(value)];
  }
  const [head, ...rest] = segments;
  let seg = head as string;
  let mode: "none" | "array" | "keys" = "none";
  if (seg.endsWith("[]")) {
    mode = "array";
    seg = seg.slice(0, -2);
  } else if (seg.endsWith("{}")) {
    mode = "keys";
    seg = seg.slice(0, -2);
  }
  const next =
    seg === ""
      ? value
      : value != null && typeof value === "object"
        ? (value as Record<string, unknown>)[seg]
        : undefined;
  if (next == null) return [];
  if (mode === "array") {
    return Array.isArray(next) ? next.flatMap((item) => extractPath(item, rest)) : [];
  }
  if (mode === "keys") {
    if (typeof next !== "object") return [];
    const keys = Object.keys(next as Record<string, unknown>);
    return rest.length
      ? keys.flatMap((k) => extractPath((next as Record<string, unknown>)[k], rest))
      : keys;
  }
  return extractPath(next, rest);
}

/** Resolve the raw reference values an event carries for a given `via`. */
export function valuesFor(event: NostrEvent, via: Source): string[] {
  if (via === "pubkey") return [event.pubkey];
  if (via === "id") return [event.id];
  if (via === "created_at") return [String(event.created_at)];
  if (via.startsWith("tag:")) {
    const name = via.slice(4);
    return event.tags.filter((t) => t[0] === name && t[1]).map((t) => t[1] as string);
  }
  if (via.startsWith("content.")) {
    const path = via.slice("content.".length);
    let parsed: unknown;
    try {
      parsed = JSON.parse(event.content);
    } catch {
      return [];
    }
    return extractPath(parsed, path.split("."));
  }
  return [];
}

function targetKinds(reg: SchemaRegistry, relation: SchemaRelation): number[] {
  if (relation.edge.targetKinds?.length) return relation.edge.targetKinds;
  const t = reg.get(relation.target);
  if (t?.kind != null) return [t.kind];
  if (t?.select?.kinds?.length) return t.select.kinds;
  return [];
}

/** Merge a target entity's marker tag-filters (e.g. `#t`) into a filter. */
function withTargetMarkers(reg: SchemaRegistry, relation: SchemaRelation, base: RelayFilter): RelayFilter {
  const t = reg.get(relation.target);
  const out: RelayFilter = { ...base };
  if (t?.select) {
    for (const [k, v] of Object.entries(t.select)) {
      if (k.startsWith("#") && Array.isArray(v)) out[k as `#${string}`] = v as string[];
    }
  }
  return out;
}

/**
 * Build the relay filter(s) that retrieve the events on the far side of a
 * relationship, given a concrete source event. Returns one filter per distinct
 * reference (e.g. one per coordinate) so results stay precise.
 */
export function edgeToFilter(
  reg: SchemaRegistry,
  source: SchemaEntity,
  relation: SchemaRelation,
  event: NostrEvent,
): RelayFilter[] {
  const { dir, via, match } = relation.edge;
  const kinds = targetKinds(reg, relation);

  // Reverse lookup: target events whose tag references THIS event.
  if (dir === "in") {
    if (!via.startsWith("tag:")) return [];
    const tagName = via.slice(4);
    const ref =
      match === "id"
        ? event.id
        : match === "pubkey"
          ? event.pubkey
          : entityCoordinate(source, event);
    const f: RelayFilter = withTargetMarkers(reg, relation, {});
    if (kinds.length) f.kinds = kinds;
    f[`#${tagName}`] = [ref];
    return [f];
  }

  // Self reference (the event itself is the link, e.g. its author).
  if (dir === "self") {
    if (match === "id" || via === "id") return [withTargetMarkers(reg, relation, kinds.length ? { kinds, ids: [event.id] } : { ids: [event.id] })];
    const f: RelayFilter = withTargetMarkers(reg, relation, { authors: [event.pubkey] });
    if (kinds.length) f.kinds = kinds;
    return [f];
  }

  // Outgoing / embedded: values the event carries.
  const values = valuesFor(event, via);
  if (values.length === 0) return [];

  if (match === "coordinate") {
    const filters: RelayFilter[] = [];
    for (const v of values) {
      const c = parseCoordinate(v);
      if (!c) continue;
      const f: RelayFilter = { kinds: [c.kind], authors: [c.pubkey] };
      if (c.dTag) f["#d"] = [c.dTag];
      filters.push(f);
    }
    return filters;
  }

  if (match === "pubkey") {
    const f: RelayFilter = withTargetMarkers(reg, relation, { authors: values });
    if (kinds.length) f.kinds = kinds;
    return [f];
  }

  if (match === "id") {
    return [{ ids: values }];
  }

  if (match === "kind") {
    const ks = values.map(Number).filter(Number.isFinite);
    return ks.length ? [{ kinds: ks }] : [];
  }

  return [];
}
