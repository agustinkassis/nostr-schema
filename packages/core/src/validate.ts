import Ajv, { type ErrorObject } from "ajv";
import { valuesFor } from "./traverse.js";
import type { NostrEvent, SchemaEntity } from "./types.js";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

function fmt(e: ErrorObject): string {
  return `${e.instancePath || "/"} ${e.message ?? ""}`.trim();
}

/**
 * Validate a schema entity document against the nostr-schema meta-schema.
 * The meta-schema (`spec/nostr-schema.meta.json`) is passed in so the core
 * library stays free of bundled JSON.
 */
export function validateEntityDoc(doc: unknown, metaSchema: object): ValidationResult {
  const ajv = new Ajv({ allErrors: true, strict: false });
  const validate = ajv.compile(metaSchema);
  const valid = validate(doc) as boolean;
  return { valid, errors: (validate.errors ?? []).map(fmt) };
}

/**
 * Structural validation of a concrete event against an entity: kind match,
 * required marker tags (from `select`), and presence of required fields.
 * Deep field-shape validation is delegated to an external schema referenced by
 * `entity.shape` (e.g. nostrability/schemata) and is intentionally not done here.
 */
export function validateEvent(entity: SchemaEntity, event: NostrEvent): ValidationResult {
  const errors: string[] = [];

  if (entity.kind != null && event.kind !== entity.kind) {
    errors.push(`kind mismatch: expected ${entity.kind}, got ${event.kind}`);
  }

  for (const [k, v] of Object.entries(entity.select ?? {})) {
    if (k.startsWith("#") && Array.isArray(v)) {
      const tagName = k.slice(1);
      const ok = event.tags.some((t) => t[0] === tagName && v.includes(t[1] as string));
      if (!ok) errors.push(`missing required tag ${k}=${(v as string[]).join("|")}`);
    }
  }

  for (const f of entity.fields) {
    if (!f.required || !f.from) continue;
    if (valuesFor(event, f.from).length === 0) {
      errors.push(`missing required field "${f.name}" (${f.from})`);
    }
  }

  return { valid: errors.length === 0, errors };
}
