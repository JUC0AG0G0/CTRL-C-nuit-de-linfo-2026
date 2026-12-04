import { describe, expect, it } from 'vitest';
import { chemin, estLibre, pointDeVue, zoneEn } from '../interieur/deplacement';
import { aUneSculpture, creerSculpture } from '../interieur/modeles/sculptures';
import { creerMateriaux } from '../interieur/modeles/fusion';
import { cheminInterieur } from '../interieurs';
import { OEUVRES } from './oeuvres';
import { PLAN_CAIRE } from './plan';

describe('visite du Musée égyptien du Caire', () => {
  it('relie la fiche de la planète aux dix œuvres', () => {
    expect(cheminInterieur('musee-egyptien')).toBe('/musee/musee-egyptien');
    expect(PLAN_CAIRE.emplacements.map(({ slug }) => slug).sort()).toEqual(OEUVRES.map(({ slug }) => slug).sort());
  });

  it.each(PLAN_CAIRE.emplacements)('permet d’atteindre et d’inspecter $slug', (emplacement) => {
    const { x, z, zone, slug } = emplacement;
    expect(zoneEn(PLAN_CAIRE, x, z)?.id).toBe(zone);
    const vue = pointDeVue(emplacement);
    const etapes = chemin(PLAN_CAIRE, PLAN_CAIRE.depart, vue);
    expect(etapes.at(-1)).toEqual(vue);
    for (const etape of etapes) expect(estLibre(PLAN_CAIRE, etape.x, etape.z)).toBe(true);
    expect(aUneSculpture(slug)).toBe(true);
    expect(creerSculpture(slug, creerMateriaux()).children.length).toBeGreaterThan(0);
  });
});
