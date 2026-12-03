import { vi } from 'vitest';

/** Faux QueryBuilder TypeORM : chaque méthode renvoie le builder, le résultat est configurable. */
export function fauxQueryBuilder(resultat: { many?: unknown[]; count?: number }) {
  const qb: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const methode of [
    'leftJoinAndSelect',
    'andWhere',
    'orderBy',
    'addOrderBy',
    'skip',
    'take',
    'loadRelationCountAndMap',
  ]) {
    qb[methode] = vi.fn(() => qb);
  }
  qb.getMany = vi.fn(async () => resultat.many ?? []);
  qb.getManyAndCount = vi.fn(async () => [resultat.many ?? [], resultat.count ?? 0]);
  return qb;
}
