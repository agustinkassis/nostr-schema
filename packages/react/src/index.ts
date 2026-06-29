export { NostrSchemaExplorer, default } from "./NostrSchemaExplorer.js";
export type { NostrSchemaExplorerProps } from "./NostrSchemaExplorer.js";
export { default as StructureCanvas } from "./StructureCanvas.js";
export { default as DataPanel } from "./DataPanel.js";
export { CATALOG, defaultRegistry, accentFor } from "./registry.js";
export type { SchemaAccent } from "./registry.js";

// Re-export the core model so consumers need only one import.
export * from "@nostr-schema/core";
