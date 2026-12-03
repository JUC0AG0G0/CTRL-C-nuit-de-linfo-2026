/** Date du jour au format AAAA-MM-JJ (UTC), comparable aux colonnes `date`. */
export function aujourdhui(maintenant: Date = new Date()): string {
  return maintenant.toISOString().slice(0, 10);
}
