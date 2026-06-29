# Contributing

Adding a schema for a NIP is the most useful contribution.

## Add an entity

1. Create `schemas/nipXX/<name>.json` (NIP folder zero-padded, e.g. `nip17`).
2. Start from the template below and follow [`spec/SPEC.md`](spec/SPEC.md).
3. Run `node scripts/build-index.mjs` to refresh `schemas/index.json`.
4. Run `pnpm test` — the catalog test validates every file against the
   meta-schema and checks that all relation targets and `ref` fields resolve.

### Template

```jsonc
{
  "$schema": "../../spec/nostr-schema.meta.json",
  "name": "my-entity",
  "label": "My Entity",
  "nip": 17,
  "kind": 30017,
  "identity": "addressable",
  "select": { "kinds": [30017] },
  "dTagPattern": "<id>",
  "fields": [
    { "name": "title", "type": "string", "from": "tag:title" }
  ],
  "relations": [
    { "name": "author", "target": "nip01/profile", "card": "one",
      "edge": { "dir": "self", "via": "pubkey" } }
  ]
}
```

## Guidelines

- Prefer **coordinate** (`kind:pubkey:d`) edges for addressable targets, `id` for
  regular events, `pubkey` for profiles.
- Use `dir: "in"` to model reverse lookups (who points at me) — it makes the
  graph navigable in both directions without duplicating data.
- Keep entity ids stable: `nipXX/<name>`.
- Don't vendor `nostrability/schemata` files (GPL-3.0); reference them with
  `shape.ref` instead.
