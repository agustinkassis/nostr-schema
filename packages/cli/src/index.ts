#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  entityId,
  SchemaRegistry,
  validateEntityDoc,
  type SchemaEntity,
} from "@nostr-schema/core";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SCHEMAS_DIR = join(ROOT, "schemas");
const META = JSON.parse(
  readFileSync(join(ROOT, "spec", "nostr-schema.meta.json"), "utf8"),
) as object;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith(".json") && name !== "index.json") out.push(p);
  }
  return out;
}

function loadCatalog(): { file: string; entity: SchemaEntity }[] {
  return walk(SCHEMAS_DIR).map((file) => ({
    file,
    entity: JSON.parse(readFileSync(file, "utf8")) as SchemaEntity,
  }));
}

const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
const red = (s: string) => `\x1b[31m${s}\x1b[0m`;

function cmdList(): void {
  const items = loadCatalog().map((c) => c.entity).sort((a, b) => entityId(a).localeCompare(entityId(b)));
  for (const e of items) {
    const kind = e.kind == null ? "virtual" : `kind:${e.kind}`;
    console.log(`${bold(entityId(e).padEnd(28))} ${dim(kind.padEnd(12))} ${e.relations.length} rel  ${dim(e.label ?? "")}`);
  }
  console.log(dim(`\n${items.length} entities`));
}

function cmdKinds(): void {
  const reg = new SchemaRegistry(loadCatalog().map((c) => c.entity));
  for (const k of reg.kinds()) {
    console.log(`${bold(String(k).padEnd(8))} ${reg.entitiesForKind(k).map((e) => entityId(e)).join(", ")}`);
  }
}

function cmdShow(id: string): void {
  const reg = new SchemaRegistry(loadCatalog().map((c) => c.entity));
  const e = reg.get(id) ?? reg.resolve(id);
  if (!e) {
    console.error(red(`No entity "${id}".`));
    process.exit(1);
  }
  console.log(JSON.stringify(e, null, 2));
  if (e.relations.length) {
    console.log(dim("\nEdges:"));
    for (const r of e.relations) {
      console.log(`  ${r.edge.dir.padEnd(6)} ${r.name} → ${r.target}  ${dim(`(${r.edge.via}${r.edge.match ? " " + r.edge.match : ""})`)}`);
    }
  }
}

function cmdValidate(): void {
  let failed = 0;
  for (const { file, entity } of loadCatalog()) {
    const { valid, errors } = validateEntityDoc(entity, META);
    const rel = file.slice(ROOT.length);
    if (valid) console.log(`${green("ok")}  ${rel}`);
    else {
      failed++;
      console.log(`${red("ERR")} ${rel}\n    ${errors.join("\n    ")}`);
    }
  }
  if (failed) {
    console.error(red(`\n${failed} file(s) failed validation.`));
    process.exit(1);
  }
  console.log(green("\nAll schemas valid."));
}

function main(): void {
  const [cmd, arg] = process.argv.slice(2);
  switch (cmd) {
    case "list":
      return cmdList();
    case "kinds":
      return cmdKinds();
    case "show":
      if (!arg) {
        console.error("usage: nostr-schema show <entity-id>");
        process.exit(1);
      }
      return cmdShow(arg);
    case "validate":
      return cmdValidate();
    default:
      console.log(`nostr-schema — catalog tool

Usage:
  nostr-schema list             List all entities
  nostr-schema kinds            List kind → entity mapping
  nostr-schema show <id>        Print one entity (e.g. nip58/badge-award)
  nostr-schema validate         Validate every schema against the meta-schema`);
  }
}

main();
