import { describe, expect, it } from "vitest";
import { SchemaRegistry } from "../registry.js";
import { edgeToFilter } from "../traverse.js";
import type { NostrEvent, SchemaEntity } from "../types.js";
import { CATALOG } from "./_catalog.js";

const reg = new SchemaRegistry(CATALOG);

function entity(id: string): SchemaEntity {
  const e = reg.get(id);
  if (!e) throw new Error(`missing entity ${id}`);
  return e;
}

function rel(id: string, name: string) {
  const e = entity(id);
  const r = e.relations.find((x) => x.name === name);
  if (!r) throw new Error(`missing relation ${id}.${name}`);
  return { e, r };
}

const ev = (over: Partial<NostrEvent>): NostrEvent => ({
  id: "evid",
  pubkey: "author",
  created_at: 1,
  kind: 0,
  tags: [],
  content: "",
  sig: "",
  ...over,
});

describe("edgeToFilter", () => {
  it("out + coordinate → precise per-coordinate filter (badge-award → definition)", () => {
    const { e, r } = rel("nip58/badge-award", "definition");
    const filters = edgeToFilter(
      reg,
      e,
      r,
      ev({ kind: 8, tags: [["a", "30009:issuerpk:bravery"]] }),
    );
    expect(filters).toEqual([{ kinds: [30009], authors: ["issuerpk"], "#d": ["bravery"] }]);
  });

  it("out + pubkey → authors filter for profiles (contacts → follows)", () => {
    const { e, r } = rel("nip02/contacts", "follows");
    const filters = edgeToFilter(
      reg,
      e,
      r,
      ev({ kind: 3, tags: [["p", "alice"], ["p", "bob"]] }),
    );
    expect(filters).toEqual([{ authors: ["alice", "bob"], kinds: [0] }]);
  });

  it("in + coordinate → reverse lookup by tag (definition → awards)", () => {
    const { e, r } = rel("nip58/badge-definition", "awards");
    const def = ev({ kind: 30009, pubkey: "issuerpk", tags: [["d", "bravery"]] });
    const filters = edgeToFilter(reg, e, r, def);
    expect(filters).toEqual([{ kinds: [8], "#a": ["30009:issuerpk:bravery"] }]);
  });

  it("self + pubkey → owner profile (relay-list → owner)", () => {
    const { e, r } = rel("nip65/relay-list", "owner");
    const filters = edgeToFilter(reg, e, r, ev({ kind: 10002, pubkey: "me" }));
    expect(filters).toEqual([{ authors: ["me"], kinds: [0] }]);
  });

  it("in + pubkey → requests to a wallet service (wallet-info → requests)", () => {
    const { e, r } = rel("nip47/wallet-info", "requests");
    const info = ev({ kind: 13194, pubkey: "service" });
    const filters = edgeToFilter(reg, e, r, info);
    expect(filters).toEqual([{ kinds: [23194], "#p": ["service"] }]);
  });

  it("out + coordinate with polymorphic targetKinds (rsvp → event)", () => {
    const { e, r } = rel("nip52/rsvp", "event");
    const filters = edgeToFilter(
      reg,
      e,
      r,
      ev({ kind: 31925, tags: [["a", "31923:host:standup"]] }),
    );
    expect(filters).toEqual([{ kinds: [31923], authors: ["host"], "#d": ["standup"] }]);
  });
});
