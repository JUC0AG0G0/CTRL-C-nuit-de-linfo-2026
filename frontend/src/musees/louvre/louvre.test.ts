import { describe, expect, it } from 'vitest';
import { chemin, estLibre, pointDeVue, zoneEn } from '../interieur/deplacement';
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
  it('place chaque œuvre une seule fois, dans sa salle', () => {
    expect(PLAN_LOUVRE.emplacements.map((e) => e.slug).sort()).toEqual(OEUVRES_LOUVRE.map((o) => o.slug).sort());
    for (const e of PLAN_LOUVRE.emplacements) {
      expect(zoneEn(PLAN_LOUVRE, e.x, e.z)?.id).toBe(e.zone);
    }
  });

  it('permet d’admirer chaque œuvre depuis un point libre', () => {
    for (const e of PLAN_LOUVRE.emplacements) {
      const vue = pointDeVue(e);
      expect(estLibre(PLAN_LOUVRE, vue.x, vue.z), e.slug).toBe(true);
    }
  });

  it('démarre sous la pyramide, sur un point libre', () => {
    const { depart } = PLAN_LOUVRE;
    expect(zoneEn(PLAN_LOUVRE, depart.x, depart.z)?.id).toBe('hall');
    expect(estLibre(PLAN_LOUVRE, depart.x, depart.z)).toBe(true);
  });

  it('relie toutes les salles : chaque œuvre est atteignable depuis le départ', () => {
    for (const e of PLAN_LOUVRE.emplacements) {
      const vue = pointDeVue(e);
      const etapes = chemin(PLAN_LOUVRE, PLAN_LOUVRE.depart, vue);
      expect(etapes.at(-1)).toEqual(vue);
      for (const etape of etapes) expect(estLibre(PLAN_LOUVRE, etape.x, etape.z), `${e.slug} ${JSON.stringify(etape)}`).toBe(true);
    }
  });

  it('a des portes qui relient bien les deux salles annoncées', () => {
    for (const p of PLAN_LOUVRE.portes) {
      const cx = (p.rect.x0 + p.rect.x1) / 2;
      const cz = (p.rect.z0 + p.rect.z1) / 2;
      expect(estLibre(PLAN_LOUVRE, cx, cz), p.zones.join('-')).toBe(true);
      for (const id of p.zones) expect(PLAN_LOUVRE.zones.some((z) => z.id === id)).toBe(true);
    }
  });
});
