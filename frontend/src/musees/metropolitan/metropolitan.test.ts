import { describe, expect, it } from 'vitest';
import { OEUVRES_METROPOLITAN } from './oeuvres';

describe('œuvres du Metropolitan Museum', () => {
  it('compte 10 œuvres aux slugs uniques', () => {
    expect(OEUVRES_METROPOLITAN).toHaveLength(10);
    expect(new Set(OEUVRES_METROPOLITAN.map((o) => o.slug)).size).toBe(10);
  });

  it.each(OEUVRES_METROPOLITAN.map((o) => [o.slug, o] as const))('%s : année d’anticipation et textes complets', (_slug, o) => {
    expect(o.annee).toBeGreaterThanOrEqual(2026);
    expect(o.annee).toBeLessThanOrEqual(2046);
    expect(o.titre.length).toBeGreaterThan(10);
    expect(o.resume.length).toBeGreaterThan(20);
    expect(o.description.length).toBeGreaterThan(40);
  });

  it('ne publie aucune note éditoriale de l’équipe', () => {
    for (const o of OEUVRES_METROPOLITAN) {
      const texte = `${o.titre} ${o.resume} ${o.description}`;
      expect(texte).not.toMatch(/à préciser|devra être|Il faudra/i);
    }
  });
});
