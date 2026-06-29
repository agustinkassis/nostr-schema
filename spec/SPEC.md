# nostr-schema specification (v0)

This document defines the **nostr-schema** format: how to describe a Nostr event
type (an *entity*), its fields, and its relationships, in a way that is portable,
machine-readable, and sufficient to (a) validate events, (b) discover/list
instances, (c) **traverse** between related events, and (d) auto-generate an
explorer. The executable form is [`nostr-schema.meta.json`](nostr-schema.meta.json)
(JSON Schema draft-07).

## 1. Entity

One JSON document = one entity (one event type, or a `virtual` derived entity).
Catalog files live at `schemas/nipXX/<name>.json`. The canonical **entity id** is
`nipXX/<name>` (NIP zero-padded to two digits), or just `<name>` when `nip` is
absent.

| Field | Req | Meaning |
| --- | --- | --- |
| `name` | ✓ | kebab-case identifier, unique within its NIP. |
| `kind` | ✓ | Nostr kind, or `null` when `identity: "virtual"`. |
| `identity` | ✓ | `regular` \| `replaceable` \| `addressable` \| `ephemeral` \| `virtual`. Determines the stable reference (id, `kind:pubkey`, or `kind:pubkey:d`). |
| `fields` | ✓ | Array of fields (may be empty). |
| `relations` | ✓ | Array of relationships (may be empty). |
| `nip` | | Source NIP number. |
| `label` | | Human label. |
| `encrypted` | | `true` if content (and possibly tags) are encrypted (NIP-04/44). |
| `select` | | Relay-filter fragment to **list** instances. |
| `dTagPattern` | | Template for the `d` tag of addressable entities. |
| `shape` | | `{ "ref": "<provider>:<path>" }` — optional pointer to an external field-shape schema. |
| `tags` | | Informative tag hints. |

## 2. Field

```jsonc
{ "name": "title", "type": "string", "from": "tag:title" }
```

- `type`: `string | number | boolean | string[] | object | ref | unknown`.
- `from` (a **Source**): where the value lives —
  `pubkey` · `id` · `created_at` · `tag:<name>` · `content.<path>`.
  `content.<path>` supports `a.b`, `arr[].field`, and `map{}` (object keys).
- `ref`: target entity id when `type` is `ref`.
- `match`, `card`, `required`, `description`: optional.

A field with no `from` is purely descriptive (e.g. a note's body, which *is* the
raw content).

## 3. Relation & edge — the traversal layer

```jsonc
{
  "name": "definition", "target": "nip58/badge-definition", "card": "one",
  "edge": { "dir": "out", "via": "tag:a", "match": "coordinate" }
}
```

`edge` is a recipe for building the relay filter that fetches the other side:

| `edge.dir` | Meaning | Filter built from |
| --- | --- | --- |
| `out` | this event carries the reference | values at `via` |
| `in` | other events reference **this** one | this event's stable ref, queried as `#<tag>` on targets |
| `self` | the event itself is the link (e.g. its `pubkey`) | `pubkey`/`id` |
| `embed` | the reference sits inside `content` | `content.<path>` |

- `edge.via`: a **Source** (`pubkey` · `id` · `tag:<name>` · `content.<path>`).
- `edge.match`: what the value represents — `coordinate` (`kind:pubkey:d`) · `id`
  (event id) · `pubkey` · `kind`.
- `edge.targetKinds`: disambiguate polymorphic targets (e.g. an RSVP whose
  `a` tag may point at kind `31922` *or* `31923`).

### Worked examples

| Edge | Source event | Resulting filter |
| --- | --- | --- |
| `out`/`tag:a`/`coordinate` | award with `["a","30009:pk:bravery"]` | `{kinds:[30009],authors:["pk"],"#d":["bravery"]}` |
| `out`/`tag:p`/`pubkey` | contacts with `p` tags | `{kinds:[0],authors:[...]}` |
| `in`/`tag:a`/`coordinate` | a badge definition | `{kinds:[8],"#a":["30009:pk:bravery"]}` |
| `self`/`pubkey` | a relay list | `{kinds:[0],authors:[<owner>]}` |

`@nostr-schema/core`'s `edgeToFilter(registry, entity, relation, event)`
implements exactly this table.

## 4. Discovery / on-Nostr schema events

A bundle of entities served under one **domain** can itself be **published to
Nostr** as an addressable event so any client can fetch a schema at runtime:

- **kind** `30700` (provisional), addressable.
- `["d", "<domain>"]` — the owning DNS domain (e.g. `nostr.org`, `lacrypta.ar`).
- `["t", "nostr-schema"]` — discovery marker. Query `{kinds:[30700],"#t":["nostr-schema"]}`.
- `["name", ...]`, `["ver", "<version>"]`, `["client", "nostr-schema"]`.
- `content` — JSON `{ name, domain, version, entities: Entity[] }`.

The publisher's pubkey is the authority. Versioning is the addressable replace +
the `version` field.

### Domain-based discovery (planned)

Because the `d` tag is the domain, a client can fetch a site's schema **from the
domain itself**. The intended flow:

1. Resolve `https://<domain>/.well-known/nostr-schema.json` → `{ pubkey, relays }`.
2. Fetch `{ kinds:[30700], authors:[pubkey], "#d":[domain] }` from those relays.

Until that resolver exists, `fetchSchemaDoc({ domain, author?, relays })` fetches
by domain directly — pass `author` as the trust anchor, or omit it to take the
newest event for the domain (unauthenticated).

## 5. Generating an explorer

A client with a registry can, for any entity:
1. **List** instances using `select` as a relay filter.
2. **Render columns** from `fields` (resolving `from`).
3. **Draw the graph** from `relations` (entities = nodes, relations = edges).
4. **Traverse** a relation on a concrete event via `edgeToFilter`, fetching the
   related events — recursively building a browsable database UI.

## 6. Prior art & positioning

| System | Field shapes | Relationships | Discovery | On-protocol |
| --- | --- | --- | --- | --- |
| NIP-89 handlers | — | kinds handled | yes | yes |
| Registry of Kinds | minimal | — | repo | no |
| nostrability/schemata | **yes** (JSON Schema) | — | npm/repo | no |
| AT Proto Lexicon | yes | strong refs (AT-URI) | DNS/NSID | yes |
| EAS schema registry | yes (ABI) | by UID | on-chain | yes |
| **nostr-schema** | via Schemata (opt) | **yes (typed edges)** | kind 30700 | yes |

nostr-schema deliberately reuses field-shape validation (Schemata) and focuses on
the **relationship + traversal** layer that none of the above provide for Nostr.
