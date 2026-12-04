import { describe, expect, it } from 'vitest';
import { voisines } from '../interieur/deplacement';
import { verifierPlan } from '../interieur/verifierPlan';
import { OEUVRES_METROPOLITAN } from './oeuvres';
import { PLAN_METROPOLITAN } from './plan';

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

describe('plan du Metropolitan Museum', () => {
  verifierPlan(PLAN_METROPOLITAN, OEUVRES_METROPOLITAN, 'hall');

  it('forme une seule boucle qui revient au Great Hall', () => {
    const boucle = ['hall', 'escalier', 'europe', 'salon', 'rampe', 'dendour', 'cour', 'hall'];
    for (let i = 1; i < boucle.length; i++) expect(voisines(PLAN_METROPOLITAN, boucle[i - 1]), boucle[i]).toContain(boucle[i]);
    expect(new Set(boucle).size).toBe(PLAN_METROPOLITAN.zones.length);
  });

  it('répartit les œuvres comme prévu : 4 à l’étage, 3 dans la cour, la vedette en vitrine', () => {
    const parZone = (ids: string[]) => PLAN_METROPOLITAN.emplacements.filter((e) => ids.includes(e.zone)).length;
    expect(parZone(['europe', 'salon'])).toBe(4);
    expect(parZone(['cour'])).toBe(3);
    expect(PLAN_METROPOLITAN.emplacements.filter((e) => e.vitrine).map((e) => e.slug)).toEqual(['supraconducteur-temperature-ambiante']);
  });
});
