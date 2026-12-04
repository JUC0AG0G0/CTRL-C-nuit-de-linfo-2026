import { describe, expect, it } from 'vitest';
import { verifierPlan } from '../interieur/verifierPlan';
import { OEUVRES_LOUVRE } from './oeuvres';
import { PLAN_LOUVRE } from './plan';

describe('œuvres du Louvre', () => {
  it('reprend les 10 œuvres de la feuille 4, avec des slugs uniques', () => {
    expect(OEUVRES_LOUVRE).toHaveLength(10);
    expect(new Set(OEUVRES_LOUVRE.map((o) => o.slug)).size).toBe(10);
  });

  it.each(OEUVRES_LOUVRE.map((o) => [o.slug, o] as const))('%s : année plausible et textes complets', (_slug, o) => {
    expect(o.annee).toBeGreaterThanOrEqual(2026);
    expect(o.annee).toBeLessThanOrEqual(2046);
    expect(o.titre.length).toBeGreaterThan(10);
    expect(o.resume.length).toBeGreaterThan(20);
    expect(o.description.length).toBeGreaterThan(40);
  });

  it('ne publie aucune note éditoriale de l’équipe', () => {
    for (const o of OEUVRES_LOUVRE) {
      const texte = `${o.titre} ${o.resume} ${o.description}`.toLowerCase();
      expect(texte).not.toMatch(/à préciser|devra être|reste à définir/);
    }
  });
});

describe('plan du Louvre', () => {
  verifierPlan(PLAN_LOUVRE, OEUVRES_LOUVRE, 'hall');
});
