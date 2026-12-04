import { describe, expect, it } from 'vitest';
import { creerMateriaux } from '../interieur/modeles/fusion';
import { aUneSculpture, creerSculpture } from '../interieur/modeles/sculptures';
import { verifierPlan } from '../interieur/verifierPlan';
import { cheminInterieur } from '../interieurs';
import { MUSEE_CAIRE } from './musee';
import { OEUVRES } from './oeuvres';
import { PLAN_CAIRE } from './plan';
import { SCULPTURES_CAIRE } from './sculptures';

describe('visite du Musée égyptien du Caire', () => {
  it('relie la fiche de la planète à l’intérieur du musée', () => {
    expect(cheminInterieur('musee-egyptien')).toBe('/musee/musee-egyptien');
    expect(MUSEE_CAIRE.id).toBe('musee-egyptien');
  });

  it.each(OEUVRES.map((o) => o.slug))('donne une sculpture-jouet à %s', (slug) => {
    expect(aUneSculpture(slug, SCULPTURES_CAIRE)).toBe(true);
    expect(creerSculpture(slug, creerMateriaux(), SCULPTURES_CAIRE).children.length).toBeGreaterThan(0);
  });
});

describe('plan du Caire', () => {
  verifierPlan(PLAN_CAIRE, OEUVRES, 'entree');
});
