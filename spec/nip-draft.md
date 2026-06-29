NIP-XX
======

Schema Registry: event-type schemas with relationships
------------------------------------------------------

`draft` `optional`

This NIP defines an addressable event that publishes a **schema** describing one
or more Nostr event types — their fields and, crucially, the **relationships**
between them — so that clients can validate, discover, traverse and explore
events generically, and interoperate across applications.

## Motivation

Nostr standardizes event *shapes* per NIP, and external projects validate those
shapes (e.g. JSON Schema collections). What is missing is a portable,
machine-readable description of **how event kinds reference one another** (badge
award → badge definition, RSVP → calendar event, NWC response → request, …).
Today every client hardcodes this knowledge. A published schema lets a client
build relay filters to walk the graph and render an explorer for kinds it has
never seen.

## The schema event

| | |
| --- | --- |
| `kind` | `30700` (addressable) |
| `d` | the owning DNS domain (e.g. `nostr.org`, `lacrypta.ar`) |
| `t` | `nostr-schema` (discovery marker) |
| `name` | human-readable name |
| `ver` | schema document version (integer, stringified) |
| `client` | `nostr-schema` |

`content` is a JSON object:

```json
{
  "name": "Nostr Core",
  "domain": "nostr.org",
  "version": 1,
  "entities": [ /* Entity[] */ ]
}
```

### Entity

```jsonc
{
  "name": "badge-award",
  "nip": 58,
  "kind": 8,
  "identity": "regular",          // regular|replaceable|addressable|ephemeral|virtual
  "select": { "kinds": [8] },     // relay-filter fragment to list instances
  "shape": { "ref": "nostrability:nips/nip-58/kind-8" }, // optional field-shape pointer
  "fields": [ /* Field[] */ ],
  "relations": [ /* Relation[] */ ]
}
```

### Field

```jsonc
{ "name": "title", "type": "string", "from": "tag:title" }
```

`from` (a *Source*) is one of `pubkey`, `id`, `created_at`, `tag:<name>`,
`content.<path>` (where `<path>` supports `a.b`, `arr[].field`, `map{}`).

### Relation

```jsonc
{
  "name": "definition",
  "target": "nip58/badge-definition",     // entity id `nipXX/name`
  "card": "one",                           // one|many
  "edge": { "dir": "out", "via": "tag:a", "match": "coordinate" }
}
```

`edge.dir` ∈ `out | in | self | embed`; `edge.via` is a *Source*; `edge.match` ∈
`coordinate | id | pubkey | kind`; optional `edge.targetKinds` disambiguates
polymorphic targets.

## Traversal

Given a concrete event and a relation, a client builds a relay filter:

- `out` + `match: coordinate` → for each coordinate `k:p:d` in `via`:
  `{ kinds:[k], authors:[p], "#d":[d] }`.
- `out` + `match: pubkey` → `{ kinds: targetKinds, authors: <values> }`.
- `out` + `match: id` → `{ ids: <values> }`.
- `in` + `match: coordinate` → `{ kinds: targetKinds, "#<via-tag>": [coordinate(event)] }`.
- `self` + `via: pubkey` → `{ kinds: targetKinds, authors: [event.pubkey] }`.
- `embed` → as `out`, reading values from `content.<path>`.

## Discovery & versioning

Clients discover schemas with `{ "kinds": [30700], "#t": ["nostr-schema"] }`,
optionally constrained by `authors` to trust a publisher, or by `#d` to fetch a
specific domain's schema. The publisher's pubkey is the authority. Because the
event is addressable, republishing under the same `d` (domain) replaces it; the
`version` field tracks document revisions.

Because the `d` tag is a domain, clients MAY resolve the domain to a publisher
and relay set (e.g. via `https://<domain>/.well-known/nostr-schema.json`) and
then fetch `{ "kinds":[30700], "authors":[<pubkey>], "#d":[<domain>] }` — letting
a site serve its schema straight from its domain.

## Relationship to other NIPs

- Complements **NIP-89** (which advertises *which app* handles a kind) by
  describing *what a kind is and how it links to others*.
- Field-shape validation MAY be delegated to external JSON-Schema collections via
  `shape.ref`; this NIP does not redefine field shapes.
- Uses standard NIP-01 tags and addressable coordinates (`kind:pubkey:d`).

## Reference implementation

`@nostr-schema/core` (`edgeToFilter`, `buildSchemaEvent`, `fetchSchemaDoc`) and a
catalog of ~23 entities across 10 NIPs:
<https://github.com/agustinkassis/nostr-schema>.

## Open questions

- Final kind number (here `30700`, provisional).
- Whether to allow splitting large schemas into per-entity addressable events
  referenced by `a` tags from a collection event.
