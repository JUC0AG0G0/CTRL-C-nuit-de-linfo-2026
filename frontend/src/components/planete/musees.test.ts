import { describe, expect, it } from 'vitest';
import { continentEn } from './continents';
import { MUSEES, museeDuContinent, museeParId } from './musees';

describe('musées', () => {
  it('place cinq musées sur des continents distincts', () => {
    expect(MUSEES).toHaveLength(5);
    expect(new Set(MUSEES.map((m) => m.continent)).size).toBe(MUSEES.length);
    for (const musee of MUSEES) expect(museeDuContinent(musee.continent)).toBe(musee);
    expect(museeDuContinent('oceanie')).toBeUndefined();
    expect(museeDuContinent('antarctique')).toBeUndefined();
    expect(new Set(MUSEES.map((m) => m.id)).size).toBe(MUSEES.length);
  });

  it.each(MUSEES.map((m) => [m.nom, m] as const))('%s est posé sur son continent', (_nom, m) => {
    expect(continentEn(m.lon, m.lat)?.id).toBe(m.continent);
  });

  it.each(MUSEES.map((m) => [m.nom, m] as const))('%s a une description et des dates en ordre', (_nom, m) => {
    expect(m.description.length).toBeGreaterThan(40);
    expect(m.dates.length).toBeGreaterThanOrEqual(3);
    const annees = m.dates.map((d) => Number(d.annee));
    expect([...annees].sort((a, b) => a - b)).toEqual(annees);
  });

  it('retrouve un musée par son identifiant', () => {
    expect(museeParId('louvre')?.ville).toBe('Paris');
    expect(museeParId('inconnu')).toBeUndefined();
  });
});
