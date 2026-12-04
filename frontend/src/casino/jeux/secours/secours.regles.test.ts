import { describe, expect, it } from 'vitest';
import { carteDepuisCode } from '../../commun/cartes';
import { hasardSequence } from '../../commun/hasard';
import type { CodeCarte } from '../../types';
import { commencer, commencerDepuis, gainSecours, parier, probabilites } from './secours.regles';

/** Paquet construit à partir des codes, dans l'ordre : la première carte est la carte courante. */
const paquet = (...codes: CodeCarte[]) => codes.map(carteDepuisCode);

describe('règles du secours', () => {
  it('commence avec la première carte du paquet, une série à 0', () => {
    const etat = commencerDepuis(paquet('5-pique', 'roi-coeur'));
    expect(etat).toMatchObject({ serie: 0, statut: 'en-cours', fin: null, precedente: null });
    expect(etat.courante.code).toBe('5-pique');
    expect(etat.paquet.map((c) => c.code)).toEqual(['roi-coeur']);
  });

  it('commence sur un paquet complet mélangé', () => {
    const etat = commencer(hasardSequence([0.5, 0.1, 0.9]));
    expect(etat.paquet).toHaveLength(51);
    expect(new Set([etat.courante, ...etat.paquet].map((c) => c.code)).size).toBe(52);
  });

  it('calcule les probabilités sur les cartes restantes de rang différent', () => {
    const etat = commencerDepuis(paquet('10-pique', '2-coeur', '5-trefle', '10-carreau', 'dame-pique'));
    const { plusHaut, plusBas } = probabilites(etat);
    expect(plusHaut).toBeCloseTo(1 / 3);
    expect(plusBas).toBeCloseTo(2 / 3);
  });

  it("renvoie 0 et 0 s'il ne reste aucune carte de rang différent", () => {
    expect(probabilites(commencerDepuis(paquet('7-pique', '7-coeur')))).toEqual({ plusHaut: 0, plusBas: 0 });
  });

  it('un bon pari augmente la série', () => {
    const etat = parier(commencerDepuis(paquet('5-pique', 'roi-coeur', '2-trefle')), 'plus-haut');
    expect(etat).toMatchObject({ serie: 1, statut: 'en-cours', fin: null });
    expect(etat.courante.code).toBe('roi-coeur');
    expect(etat.precedente?.code).toBe('5-pique');
    expect(etat.paquet.map((c) => c.code)).toEqual(['2-trefle']);
  });

  it('un bon pari « plus bas » augmente aussi la série', () => {
    expect(parier(commencerDepuis(paquet('roi-coeur', '5-pique')), 'plus-bas').serie).toBe(1);
  });

  it('un mauvais pari termine la série et montre les deux cartes', () => {
    const etat = parier(commencerDepuis(paquet('5-pique', 'roi-coeur', '2-trefle')), 'plus-bas');
    expect(etat).toMatchObject({ serie: 0, statut: 'terminee', fin: 'erreur' });
    expect(etat.precedente?.code).toBe('5-pique');
    expect(etat.courante.code).toBe('roi-coeur');
  });

  it('retire une carte égale avant de comparer', () => {
    const etat = parier(commencerDepuis(paquet('7-pique', '7-coeur', '9-trefle')), 'plus-haut');
    expect(etat).toMatchObject({ serie: 1, statut: 'en-cours' });
    expect(etat.courante.code).toBe('9-trefle');
    expect(etat.paquet).toEqual([]);
  });

  it("termine sur « plus-de-cartes » s'il ne reste que des cartes égales", () => {
    const etat = parier(commencerDepuis(paquet('7-pique', '7-coeur', '7-trefle')), 'plus-haut');
    expect(etat).toMatchObject({ serie: 0, statut: 'terminee', fin: 'plus-de-cartes', paquet: [] });
    expect(etat.courante.code).toBe('7-pique');
  });

  it('ne change pas une série terminée', () => {
    const fin = parier(commencerDepuis(paquet('5-pique', 'roi-coeur', '2-trefle')), 'plus-bas');
    expect(parier(fin, 'plus-haut')).toBe(fin);
  });

  it.each([
    [0, 2],
    [4, 2],
    [19, 1],
    [20, 0],
    [35, 0],
  ])('gainSecours(%i) = %i', (solde, gain) => expect(gainSecours(solde)).toBe(gain));
});
