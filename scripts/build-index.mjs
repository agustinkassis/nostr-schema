#!/usr/bin/env node
// Generates schemas/index.json — a manifest of every entity in the catalog.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const schemasDir = join(root, "schemas");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith(".json") && name !== "index.json") out.push(p);
  }
  return out;
}

const pad = (n) => `nip${String(n).padStart(2, "0")}`;
const files = walk(schemasDir).sort();
const entities = [];
const byKind = {};

for (const file of files) {
  const e = JSON.parse(readFileSync(file, "utf8"));
  const id = e.nip != null ? `${pad(e.nip)}/${e.name}` : e.name;
  entities.push({
    id,
    name: e.name,
    label: e.label ?? e.name,
    nip: e.nip ?? null,
    kind: e.kind,
    identity: e.identity,
    relations: (e.relations ?? []).length,
    file: relative(root, file),
  });
  if (e.kind != null) (byKind[e.kind] ??= []).push(id);
}

entities.sort((a, b) => a.id.localeCompare(b.id));
const manifest = {
  name: "nostr-schema core catalog",
  version: 1,
  count: entities.length,
  nips: [...new Set(entities.map((e) => e.nip).filter((n) => n != null))].sort((a, b) => a - b),
  byKind: Object.fromEntries(Object.entries(byKind).sort((a, b) => Number(a[0]) - Number(b[0]))),
  entities,
};

writeFileSync(join(schemasDir, "index.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`Wrote schemas/index.json — ${entities.length} entities across ${manifest.nips.length} NIPs.`);
