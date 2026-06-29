import { describe, expect, it } from "vitest";
import { coordinate, eventCoordinate, parseCoordinate } from "../coordinate.js";

describe("coordinate", () => {
  it("formats kind:pubkey:d", () => {
    expect(coordinate(30009, "pk", "bravery")).toBe("30009:pk:bravery");
    expect(coordinate(0, "pk")).toBe("0:pk:");
  });

  it("parses coordinates with colons in the d tag", () => {
    expect(parseCoordinate("30078:pk:app:project:42")).toEqual({
      kind: 30078,
      pubkey: "pk",
      dTag: "app:project:42",
    });
    expect(parseCoordinate("nonsense")).toBeNull();
  });

  it("derives identity by storage class", () => {
    const ev = { id: "id1", pubkey: "pk", kind: 30009, tags: [["d", "bravery"]] };
    expect(eventCoordinate("addressable", ev)).toBe("30009:pk:bravery");
    expect(eventCoordinate("replaceable", ev)).toBe("30009:pk");
    expect(eventCoordinate("regular", ev)).toBe("id1");
  });
});
