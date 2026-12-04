import { describe, expect, it, vi } from 'vitest';
import { type Hasard, hasardSequence } from '../../commun/hasard';
import { decisionIa, ouvertureIa } from './des.ia';
import type { Annonce, EtatDes } from './des.regles';

/** Tour de l'IA, dés [5, 5, 5, 2, 3], joueur à 5 dés, face à `annonce` du joueur. */
function tourIa(annonce: Annonce | null, partiel: Partial<EtatDes> = {}): EtatDes {
  return {
    mise: 10,
    desJoueur: [1, 2, 3, 4, 6],
    desIa: [5, 5, 5, 2, 3],
    tour: 'ia',
    annonce,
    auteurAnnonce: annonce ? 'joueur' : null,
    statut: 'en-cours',
    dernierResultat: null,
    manches: 0,
    gagnant: null,
    ...partiel,
  };
}

/** Un hasard qui échoue s'il est consulté. */
const sansHasard = (): Hasard => ({ entier: vi.fn(), reel: vi.fn() });

describe('ouvertureIa', () => {
  it('ouvre sur sa valeur la plus présente', () => expect(ouvertureIa([5, 5, 5, 2, 3], 5)).toEqual({ quantite: 3, valeur: 5 }));

  it("ouvre sur la plus haute valeur en cas d'égalité", () =>
    expect(ouvertureIa([2, 2, 6, 6, 1], 6)).toEqual({ quantite: 3, valeur: 6 }));
});

describe('decisionIa', () => {
  it('ouvre sans consommer de hasard quand il n’y a pas d’annonce', () => {
    const hasard = sansHasard();
    expect(decisionIa(tourIa(null), hasard)).toEqual({ type: 'annoncer', annonce: { quantite: 3, valeur: 5 } });
    expect(hasard.reel).not.toHaveBeenCalled();
  });

  it('crie « Menteur ! » sous 35 %', () => {
    // L'IA n'a pas de 4 : P(Bin(5, 1/6) ≥ 2) ≈ 0.196
    const hasard = sansHasard();
    expect(decisionIa(tourIa({ quantite: 2, valeur: 4 }), hasard)).toEqual({ type: 'menteur' });
    expect(hasard.reel).not.toHaveBeenCalled();
    expect(hasard.entier).not.toHaveBeenCalled();
  });

  it('surenchérit avec la surenchère minimale la plus probable', () =>
    // Elle a trois 5 : (2, 5) est vraie à coup sûr
    expect(decisionIa(tourIa({ quantite: 2, valeur: 3 }), hasardSequence([0.5]))).toEqual({
      type: 'annoncer',
      annonce: { quantite: 2, valeur: 5 },
    }));

  it('départage à probabilité égale par la plus petite quantité, puis la plus haute valeur', () =>
    // Dés [5, 5, 6, 6, 1] face à (1, 2) : (1, 5) et (1, 6) sont sûres et de même quantité → la valeur 6
    expect(decisionIa(tourIa({ quantite: 1, valeur: 2 }, { desIa: [5, 5, 6, 6, 1] }), hasardSequence([0.5]))).toEqual({
      type: 'annoncer',
      annonce: { quantite: 1, valeur: 6 },
    }));

  it('bluffe sur une valeur absente', () =>
    // Valeurs absentes [1, 4, 6] ; entier(3) = 0 → 1 ; minimale sur 1 après (2, 3) : (3, 1)
    expect(decisionIa(tourIa({ quantite: 2, valeur: 3 }), hasardSequence([0.1, 0]))).toEqual({
      type: 'annoncer',
      annonce: { quantite: 3, valeur: 1 },
    }));

  it('ne bluffe pas quand elle a toutes les valeurs', () =>
    expect(
      decisionIa(tourIa({ quantite: 1, valeur: 1 }, { desIa: [1, 2, 3, 4, 5, 6] }), hasardSequence([0.1, 0])),
    ).toEqual({ type: 'annoncer', annonce: { quantite: 1, valeur: 6 } }));

  it("crie « Menteur ! » quand aucune surenchère n'est possible", () =>
    // Le joueur n'a plus de dé (état artificiel) : (5, 6) est vraie à coup sûr, mais rien ne la dépasse
    expect(decisionIa(tourIa({ quantite: 5, valeur: 6 }, { desIa: [6, 6, 6, 6, 6], desJoueur: [] }), sansHasard())).toEqual({
      type: 'menteur',
    }));
});
