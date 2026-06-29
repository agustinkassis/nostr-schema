import { describe, expect, it } from "vitest";
import { buildSchemaEvent, parseSchemaContent, SCHEMA_KIND } from "../nostr.js";
import type { NostrSchemaDoc } from "../types.js";
import { CATALOG } from "./_catalog.js";

const doc: NostrSchemaDoc = {
  name: "Nostr Core",
  namespace: "org.nostr.core",
  version: 1,
  description: "Core catalog",
  entities: CATALOG,
};

describe("on-Nostr schema event", () => {
  it("round-trips build → parse", () => {
    const unsigned = buildSchemaEvent(doc, "publisherpk", 1700000000);
    expect(unsigned.kind).toBe(SCHEMA_KIND);
    expect(unsigned.tags).toContainEqual(["d", "org.nostr.core"]);
    expect(unsigned.tags).toContainEqual(["t", "nostr-schema"]);
    const parsed = parseSchemaContent(unsigned);
    expect(parsed).toEqual(doc);
  });

  it("rejects malformed content", () => {
    expect(parseSchemaContent({ content: "not json" })).toBeNull();
    expect(parseSchemaContent({ content: JSON.stringify({ foo: 1 }) })).toBeNull();
  });
});
