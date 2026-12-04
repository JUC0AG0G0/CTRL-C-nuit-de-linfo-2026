import type { ResumeManche } from '../types';

/** Outil de test : un vol de la Fusée encaissé à `encaisse` (`null` = explosé) avant une explosion à `explosion`. */
export function vol(explosion: number, encaisse: number | null, mise = 10): ResumeManche {
  const gain = encaisse === null ? 0 : Math.floor(mise * encaisse + 1e-9);
  return { mise, gain, decisions: { explosion, multiplicateurEncaisse: encaisse }, termineeLe: '2026-12-04T00:00:00.000Z' };
}
