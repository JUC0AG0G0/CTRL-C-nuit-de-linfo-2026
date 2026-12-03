import { describe, expect, it } from 'vitest';
import { CONTINENTS, continentEn } from './continents';
import { MUSEES, museeDuContinent, museeParId } from './musees';

describe('musées', () => {
  it('place exactement un musée par continent', () => {
    for (const c of CONTINENTS) {
      expect(MUSEES.filter((m) => m.continent === c.id)).toHaveLength(1);
      expect(museeDuContinent(c.id)?.continent).toBe(c.id);
    }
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
