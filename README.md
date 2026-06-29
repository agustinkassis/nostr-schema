# nostr-schema

**A schema format, catalog and tooling for Nostr** — declare event types, their
fields and the **relationships** between them, so events can be validated,
discovered, **traversed**, and **explored** across apps.

Think *Prisma schema*, but for Nostr: instead of tables and foreign keys you
describe **kinds**, the fields they carry (in `content`, in tags, or on the event
itself), and **how one event references another** (a-tag coordinates, p-tags,
e-tags, embedded ids). From that description, tooling can auto-build relay
filters to walk the graph and render an explorer.

> Status: early. The on-Nostr schema event kind (`30700`) is **provisional**.

## Why

Nostr already standardizes *event shapes* per NIP, and projects like
[`nostrability/schemata`](https://github.com/nostrability/schemata) validate
those shapes with JSON Schema. What's missing is a portable, machine-readable
description of **how kinds relate** — the layer that lets a client answer
"given this badge award, fetch its definition and recipients" without hardcoding
every NIP. `nostr-schema` adds exactly that **relationship + traversal** layer on
top of field shapes, and ships a catalog for the core NIPs.

See the research and prior-art comparison in [`spec/SPEC.md`](spec/SPEC.md) and
the draft NIP in [`spec/nip-draft.md`](spec/nip-draft.md).

## What's inside (pnpm monorepo)

| Path | What |
| --- | --- |
| [`spec/`](spec) | The format: human spec, executable **meta-schema**, and the **draft NIP**. |
| [`schemas/`](schemas) | The **catalog** — one JSON per kind, ~23 entities across 10 core NIPs. |
| [`packages/core`](packages/core) | `@nostr-schema/core` — registry, validation, **relationship traversal**, on-Nostr schema events. |
| [`packages/react`](packages/react) | `@nostr-schema/react` — **drop-in React components** (`<NostrSchemaExplorer />`) that render the whole explorer. |
| [`packages/cli`](packages/cli) | `nostr-schema` CLI — list / validate / inspect the catalog. |
| [`apps/explorer`](apps/explorer) | The explorer as a thin app, consuming `@nostr-schema/react`. |

## The model in 30 seconds

A schema **entity** describes one event type:

```jsonc
{
  "name": "badge-award", "nip": 58, "kind": 8, "identity": "regular",
  "select": { "kinds": [8] },                 // how to LIST instances
  "fields": [
    { "name": "badge", "type": "ref", "from": "tag:a",
      "ref": "nip58/badge-definition", "match": "coordinate" }
  ],
  "relations": [
    { "name": "definition", "target": "nip58/badge-definition", "card": "one",
      "edge": { "dir": "out", "via": "tag:a", "match": "coordinate" } },
    { "name": "recipients", "target": "nip01/profile", "card": "many",
      "edge": { "dir": "out", "via": "tag:p", "match": "pubkey" } }
  ]
}
```

`relations[].edge` is the novel bit — a recipe a machine can turn into a relay
filter:

```ts
import { SchemaRegistry, edgeToFilter } from "@nostr-schema/core";

const reg = new SchemaRegistry(allEntities);
const award = reg.get("nip58/badge-award")!;
const rel = award.relations.find(r => r.name === "definition")!;

edgeToFilter(reg, award, rel, awardEvent);
// → [{ kinds: [30009], authors: ["<issuer>"], "#d": ["bravery"] }]
```

`edge.dir` is `out | in | self | embed`; `edge.via` is `pubkey | tag:<name> |
content.<path>`; `edge.match` is `coordinate | id | pubkey | kind`. Together they
describe outgoing references, reverse lookups, self-references (e.g. author) and
ids embedded in content.

## Embed the explorer (React)

The whole explorer ships as a component. Install the package and render it —
import the stylesheet once:

```tsx
import { NostrSchemaExplorer } from "@nostr-schema/react";
import "@nostr-schema/react/styles.css";

export default function App() {
  return (
    <div style={{ height: "100vh" }}>
      {/* Bundled core catalog by default; pass `entities` for your own. */}
      <NostrSchemaExplorer relay="wss://relay.damus.io" />
    </div>
  );
}
```

`@nostr-schema/react` also exports `StructureCanvas`, `DataPanel`, `CATALOG`,
`defaultRegistry`, and re-exports all of `@nostr-schema/core`, so a single import
gets you the model, the data, and the UI.

## Quick start (repo)

```bash
pnpm install
pnpm build        # build core + react (JS, types, styles.css)
pnpm test         # validate the catalog + traversal engine
pnpm validate     # validate every schema against the meta-schema
pnpm explorer     # run the visual explorer
```

## Catalog coverage (v0)

NIP-01 (profile, note) · NIP-02 (contacts) · NIP-58 (badges) · NIP-47 (NWC) ·
NIP-65 (relay list) · NIP-23 (long-form) · NIP-51 (lists) · NIP-78 (app data) ·
NIP-89 (handlers) · NIP-52 (calendar). Adding more is a contribution — see
[`CONTRIBUTING.md`](CONTRIBUTING.md).

## Relationship to nostrability/schemata

We **don't** reinvent field-shape validation. Each entity can carry a
`shape.ref` pointing at a [`@nostrability/schemata`](https://github.com/nostrability/schemata)
schema; deep content validation is delegated there when that (GPL-3.0) package is
installed. Their schemas are **not vendored** here — `nostr-schema` stays MIT and
adds only the relationship/traversal layer. See [`LICENSE`](LICENSE).

## License

MIT © Agustin Kassis. See [`LICENSE`](LICENSE).
