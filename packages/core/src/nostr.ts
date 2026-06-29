import type { NostrEvent, NostrSchemaDoc } from "./types.js";

/** Provisional addressable kind for on-Nostr schema events (TBD via NIP review). */
export const SCHEMA_KIND = 30700;
export const SCHEMA_T_TAG = "nostr-schema";
export const SCHEMA_VERSION = 1;
export const SCHEMA_CLIENT_TAG = "nostr-schema";

export function schemaDTag(namespace: string): string {
  return namespace;
}

export type UnsignedEvent = Omit<NostrEvent, "id" | "sig">;

/** Serialize a schema bundle into an unsigned kind-30700 event (caller signs). */
export function buildSchemaEvent(
  doc: NostrSchemaDoc,
  pubkey: string,
  createdAt: number,
): UnsignedEvent {
  return {
    kind: SCHEMA_KIND,
    pubkey,
    created_at: createdAt,
    content: JSON.stringify(doc),
    tags: [
      ["d", schemaDTag(doc.namespace)],
      ["t", SCHEMA_T_TAG],
      ["name", doc.name],
      ["ver", String(doc.version)],
      ["client", SCHEMA_CLIENT_TAG],
    ],
  };
}

/** Parse a schema event's content back into a doc. Returns null if invalid. */
export function parseSchemaContent(event: Pick<NostrEvent, "content">): NostrSchemaDoc | null {
  try {
    const doc = JSON.parse(event.content) as NostrSchemaDoc;
    if (!doc || typeof doc !== "object") return null;
    if (typeof doc.namespace !== "string" || !Array.isArray(doc.entities)) return null;
    return doc;
  } catch {
    return null;
  }
}

export interface FetchSchemaOptions {
  namespace: string;
  /** Hex pubkey of the schema publisher (trust anchor). */
  author: string;
  relays: string[];
  timeoutMs?: number;
}

/**
 * Discover and fetch a published schema bundle from relays. Uses nostr-tools'
 * SimplePool (dynamically imported so the package has no hard runtime cost when
 * the fetch path is unused).
 */
export async function fetchSchemaDoc(opts: FetchSchemaOptions): Promise<NostrSchemaDoc | null> {
  const { namespace, author, relays, timeoutMs = 4000 } = opts;
  const { SimplePool } = await import("nostr-tools/pool");
  const pool = new SimplePool();
  const events: NostrEvent[] = [];
  const closer = pool.subscribe(
    relays,
    { kinds: [SCHEMA_KIND], authors: [author], "#d": [schemaDTag(namespace)] },
    { onevent: (ev: NostrEvent) => events.push(ev) },
  );
  await new Promise((r) => setTimeout(r, timeoutMs));
  closer.close();
  try {
    pool.close(relays);
  } catch {
    /* noop */
  }
  events.sort((a, b) => b.created_at - a.created_at);
  for (const ev of events) {
    const doc = parseSchemaContent(ev);
    if (doc) return doc;
  }
  return null;
}
