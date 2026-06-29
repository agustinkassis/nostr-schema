import { entityId, type SchemaEntity } from "./types.js";

/** In-memory index over a set of schema entities. */
export class SchemaRegistry {
  private readonly byIdMap = new Map<string, SchemaEntity>();
  private readonly byKindMap = new Map<number, SchemaEntity[]>();

  constructor(entities: SchemaEntity[] = []) {
    for (const e of entities) this.add(e);
  }

  add(entity: SchemaEntity): this {
    const id = entityId(entity);
    this.byIdMap.set(id, entity);
    if (entity.kind != null) {
      const arr = this.byKindMap.get(entity.kind) ?? [];
      arr.push(entity);
      this.byKindMap.set(entity.kind, arr);
    }
    return this;
  }

  id(entity: SchemaEntity): string {
    return entityId(entity);
  }

  get(id: string): SchemaEntity | undefined {
    return this.byIdMap.get(id);
  }

  /** Resolve a relation/field `ref`. Accepts a full id (`nip58/badge-award`) or
   *  a bare name if unambiguous. */
  resolve(ref: string): SchemaEntity | undefined {
    const direct = this.byIdMap.get(ref);
    if (direct) return direct;
    const matches = [...this.byIdMap.values()].filter((e) => e.name === ref);
    return matches.length === 1 ? matches[0] : undefined;
  }

  entitiesForKind(kind: number): SchemaEntity[] {
    return this.byKindMap.get(kind) ?? [];
  }

  all(): SchemaEntity[] {
    return [...this.byIdMap.values()];
  }

  kinds(): number[] {
    return [...this.byKindMap.keys()].sort((a, b) => a - b);
  }

  /** Edges incident to `id`, both declared-here (out) and pointing-here (in). */
  related(id: string): SchemaEntity[] {
    const out = new Set<string>();
    this.get(id)?.relations.forEach((r) => out.add(r.target));
    for (const e of this.all()) {
      if (entityId(e) === id) continue;
      if (e.relations.some((r) => r.target === id)) out.add(entityId(e));
    }
    return [...out].map((rid) => this.get(rid)).filter((e): e is SchemaEntity => !!e);
  }
}
