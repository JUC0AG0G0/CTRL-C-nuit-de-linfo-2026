import { describe, expect, it } from 'vitest';
import { chemin, estLibre, pointDeVue, zoneEn } from '../interieur/deplacement';
import { aUneSculpture, creerSculpture } from '../interieur/modeles/sculptures';
import { creerMateriaux } from '../interieur/modeles/fusion';
import { creerDecors } from '../interieur/modeles/decor';
import { cheminInterieur } from '../interieurs';
import { OEUVRES_MASP } from './oeuvres';
import { PLAN_MASP } from './plan';
import { SCULPTURES_MASP } from './sculptures';

describe('visite du MASP', () => {
  it('relie la fiche de la planète aux dix œuvres', () => {
    expect(cheminInterieur('masp')).toBe('/musee/masp');
    expect(PLAN_MASP.emplacements.map(({ slug }) => slug).sort()).toEqual(OEUVRES_MASP.map(({ slug }) => slug).sort());
  });

  it('garde les cloisons basses et place la foule dans la galerie', () => {
    expect(PLAN_MASP.zones.every((zone) => zone.hauteurMur <= 3)).toBe(true);
    expect(PLAN_MASP.foule).toHaveLength(2);
    for (const visiteur of PLAN_MASP.foule) {
      expect(zoneEn(PLAN_MASP, visiteur.x, visiteur.z)?.id).toBe('galerie-chevalets');
      expect(estLibre(PLAN_MASP, visiteur.x, visiteur.z)).toBe(true);
    }
  });

  it.each(PLAN_MASP.emplacements)('permet d’atteindre et d’inspecter $slug', (emplacement) => {
    const { x, z, zone, slug } = emplacement;
    expect(zoneEn(PLAN_MASP, x, z)?.id).toBe(zone);
    const vue = pointDeVue(emplacement);
    const etapes = chemin(PLAN_MASP, PLAN_MASP.depart, vue);
    expect(etapes.at(-1)).toEqual(vue);
    for (const etape of etapes) expect(estLibre(PLAN_MASP, etape.x, etape.z)).toBe(true);
    expect(aUneSculpture(slug, SCULPTURES_MASP)).toBe(true);
    expect(creerSculpture(slug, creerMateriaux(), SCULPTURES_MASP).children.length).toBeGreaterThan(0);
  });

  it('génère le volume suspendu, les piliers et les chevalets stylisés', () => {
    const decors = creerDecors(PLAN_MASP, creerMateriaux());
    expect(decors.name).toBe('decors');
    expect(decors.children).toHaveLength(2);
    expect(decors.children[0]).toHaveProperty('geometry');
    expect(decors.children[1]).toHaveProperty('geometry');
  });
});
