/**
 * nostr-schema core type model.
 *
 * A `SchemaEntity` describes ONE Nostr event type (a kind, or a virtual/derived
 * entity): how to recognise/query its instances, what fields it carries (and
 * where each field lives — in `content`, in a tag, or on the event itself), and
 * how it relates to other entities. The `relations[].edge` is the novel bit: a
 * machine-readable recipe for building a relay filter that traverses the edge.
 */

/** Event storage class (NIP-01). `virtual` = derived/conceptual, not on relays. */
export type Identity =
  | "regular"
  | "replaceable"
  | "addressable"
  | "ephemeral"
  | "virtual";

/** Where a value lives. `tag:<name>` = first matching tag; `content.<path>` =
 *  JSON path inside parsed content (supports `a.b` and `arr[].field`). */
export type Source =
  | "pubkey"
  | "id"
  | "created_at"
  | `tag:${string}`
  | `content.${string}`;

/** What a reference value represents on the wire. */
export type EdgeMatch = "coordinate" | "id" | "pubkey" | "kind";

/** Direction of a relationship edge relative to the source entity:
 *  - `out`   — this event carries the reference (tag/content) pointing at target
 *  - `in`    — target events carry a reference pointing back at this one
 *  - `self`  — the reference is the event itself (e.g. its `pubkey`)
 *  - `embed` — the reference lives inside this event's content JSON */
export type EdgeDir = "out" | "in" | "self" | "embed";

export type Cardinality = "one" | "many";

export type FieldType =
  | "string"
  | "number"
  | "boolean"
  | "string[]"
  | "object"
  | "ref"
  | "unknown";

/** Relay filter fragment used to LIST instances of an entity. Mirrors NIP-01
 *  filters; tag filters use the `#<tag>` convention. */
export interface SchemaSelect {
  kinds?: number[];
  authors?: string[];
  ids?: string[];
  limit?: number;
  [tagFilter: `#${string}`]: string[] | undefined;
}

/** Soft pointer to an external field-shape schema (e.g. nostrability/schemata).
 *  Resolved only if that optional dependency is present. */
export interface ShapeRef {
  ref: string;
}

export interface SchemaField {
  name: string;
  type: FieldType;
  /** Where the value comes from. Omitted for purely descriptive fields. */
  from?: Source;
  /** Entity id (`nipXX/name`) when `type` is `ref`. */
  ref?: string;
  match?: EdgeMatch;
  card?: Cardinality;
  required?: boolean;
  description?: string;
}

export interface SchemaEdge {
  dir: EdgeDir;
  /** `pubkey` | `id` | `tag:<name>` | `content.<path>` */
  via: Source;
  match?: EdgeMatch;
  /** Constrain/disambiguate polymorphic targets (e.g. RSVP → 31922|31923). */
  targetKinds?: number[];
}

export interface SchemaRelation {
  name: string;
  /** Target entity id (`nipXX/name`). */
  target: string;
  card: Cardinality;
  description?: string;
  edge: SchemaEdge;
}

export interface SchemaTagHint {
  tag: string;
  value?: string;
  description?: string;
}

/** One event type. Files under `schemas/**` each export one of these. */
export interface SchemaEntity {
  name: string;
  label?: string;
  nip?: number;
  /** Nostr kind, or `null` for `identity: "virtual"`. */
  kind: number | null;
  identity: Identity;
  /** Content (and possibly tags) are encrypted (NIP-04/44). */
  encrypted?: boolean;
  description?: string;
  /** How to list instances on a relay. */
  select?: SchemaSelect;
  /** d-tag template for addressable entities, e.g. `app:project:<id>`. */
  dTagPattern?: string;
  /** Optional alignment to an external field-shape schema. */
  shape?: ShapeRef;
  fields: SchemaField[];
  relations: SchemaRelation[];
  tags?: SchemaTagHint[];
}

/** A publishable bundle of entities served under one domain — the payload of an
 *  on-Nostr schema event (kind 30700). The `domain` is the discovery key: it is
 *  the event's `d` tag, and is intended to be resolvable (e.g. via a
 *  `.well-known` document) so clients can auto-fetch a site's schema from its
 *  domain. */
export interface NostrSchemaDoc {
  name: string;
  /** DNS domain that owns/serves this schema, e.g. `nostr.org` or `lacrypta.ar`. */
  domain: string;
  version: number;
  description?: string;
  entities: SchemaEntity[];
}

/** Minimal signed-event shape (compatible with nostr-tools). */
export interface NostrEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: string[][];
  content: string;
  sig: string;
}

/** Entity id helper: `nipXX/name` (NIP zero-padded to 2 digits) when `nip` is
 *  present, else just `name`. Matches the `schemas/nipXX/<name>.json` layout. */
export function entityId(entity: Pick<SchemaEntity, "name" | "nip">): string {
  if (entity.nip == null) return entity.name;
  return `nip${String(entity.nip).padStart(2, "0")}/${entity.name}`;
}
