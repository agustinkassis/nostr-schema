import { describe, expect, it } from "vitest";
import { SchemaRegistry } from "../registry.js";
import { validateEntityDoc } from "../validate.js";
import { entityId } from "../types.js";
import { CATALOG, CATALOG_FILES, META } from "./_catalog.js";

const reg = new SchemaRegistry(CATALOG);

describe("catalog", () => {
  it("has the expected size", () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(20);
  });

  it("every entity conforms to the meta-schema", () => {
    const failures: string[] = [];
    for (const [path, doc] of Object.entries(CATALOG_FILES)) {
      const { valid, errors } = validateEntityDoc(doc, META);
      if (!valid) failures.push(`${path}: ${errors.join("; ")}`);
    }
    expect(failures).toEqual([]);
  });

  it("every relation target resolves to a known entity", () => {
    const dangling: string[] = [];
    for (const e of CATALOG) {
      for (const r of e.relations) {
        if (!reg.get(r.target)) dangling.push(`${entityId(e)} → ${r.target} (relation "${r.name}")`);
      }
    }
    expect(dangling).toEqual([]);
  });

  it("every ref field resolves to a known entity", () => {
    const dangling: string[] = [];
    for (const e of CATALOG) {
      for (const f of e.fields) {
        if (f.type === "ref" && f.ref && !reg.get(f.ref)) {
          dangling.push(`${entityId(e)}.${f.name} → ${f.ref}`);
        }
      }
    }
    expect(dangling).toEqual([]);
  });
});
