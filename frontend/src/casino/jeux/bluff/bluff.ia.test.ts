import { describe, expect, it } from 'vitest';
import { carteDepuisCode } from '../../commun/cartes';
import { hasardCrypto, hasardSequence } from '../../commun/hasard';
import type { CodeCarte } from '../../types';
import { decisionIa, STRATEGIE_NASH } from './bluff.ia';
import { type ActionBluff, type Acteur, actionsPossibles, aQuiDeParler, distribuerDepuis, jouer, VALEURS_KUHN } from './bluff.regles';

/** Manche où l'IA tient `valeur` (le joueur une autre carte), après les actions déjà jouées. */
function situation(valeur: string, actions: readonly ActionBluff[], premier: Acteur) {
  const carteJoueur = valeur === 'valet' ? 'roi-coeur' : 'valet-coeur';
  const depart = distribuerDepuis(carteDepuisCode(carteJoueur), carteDepuisCode(`${valeur}-pique` as CodeCarte), premier);
  return actions.reduce((etat, action) => jouer(etat, aQuiDeParler(etat)!, action), depart);
}

describe("IA du Bluff à l'équilibre de Nash", () => {
  it('lit les probabilités de bluff de la stratégie de Nash', () => {
    expect(STRATEGIE_NASH).toEqual({ bluffPremier: 1 / 6, bluffSecond: 1 / 3 });
  });

  it.each([
    ['valet', [], 'ia', 0.1, 'miser'],
    ['valet', [], 'ia', 0.5, 'passer'],
    ['dame', [], 'ia', 0, 'passer'],
    ['roi', [], 'ia', 0.4, 'miser'],
    ['roi', [], 'ia', 0.6, 'passer'],
    ['valet', ['passer', 'miser'], 'ia', 0, 'se-coucher'],
    ['dame', ['passer', 'miser'], 'ia', 0.4, 'suivre'],
    ['dame', ['passer', 'miser'], 'ia', 0.6, 'se-coucher'],
    ['roi', ['passer', 'miser'], 'ia', 0.99, 'suivre'],
    ['dame', ['miser'], 'joueur', 0.3, 'suivre'],
    ['dame', ['miser'], 'joueur', 0.4, 'se-coucher'],
    ['valet', ['miser'], 'joueur', 0, 'se-coucher'],
    ['roi', ['miser'], 'joueur', 0.99, 'suivre'],
    ['valet', ['passer'], 'joueur', 0.3, 'miser'],
    ['valet', ['passer'], 'joueur', 0.4, 'passer'],
    ['dame', ['passer'], 'joueur', 0, 'passer'],
    ['roi', ['passer'], 'joueur', 0.99, 'miser'],
  ] as const)('%s, après %j (premier : %s), tirage %f → %s', (valeur, actions, premier, tirage, attendu) => {
    expect(decisionIa(situation(valeur, actions, premier), STRATEGIE_NASH, hasardSequence([tirage]))).toBe(attendu);
  });

  it('respecte la stratégie passée en paramètre', () => {
    const valetOuverture = situation('valet', [], 'ia');
    expect(decisionIa(valetOuverture, { bluffPremier: 0, bluffSecond: 0 }, hasardSequence([0]))).toBe('passer');
    expect(decisionIa(valetOuverture, { bluffPremier: 0.8, bluffSecond: 0.8 }, hasardSequence([0.5]))).toBe('miser');
  });

  it('ne tire au hasard que si la table le demande', () => {
    let tirages = 0;
    const compteur = { entier: () => 0, reel: () => (tirages++, 0) };
    decisionIa(situation('roi', ['passer'], 'joueur'), STRATEGIE_NASH, compteur);
    expect(tirages).toBe(0);
    decisionIa(situation('roi', [], 'ia'), STRATEGIE_NASH, compteur);
    expect(tirages).toBe(1);
  });

  it('renvoie toujours une action de actionsPossibles', () => {
    const sequences: [readonly ActionBluff[], Acteur][] = [
      [[], 'ia'],
      [['passer', 'miser'], 'ia'],
      [['miser'], 'joueur'],
      [['passer'], 'joueur'],
    ];
    for (const valeur of VALEURS_KUHN) {
      for (const [actions, premier] of sequences) {
        const etat = situation(valeur, actions, premier);
        for (let i = 0; i < 20; i++) expect(actionsPossibles(etat)).toContain(decisionIa(etat, STRATEGIE_NASH, hasardCrypto));
      }
    }
  });

  it("refuse de décider quand ce n'est pas à l'IA de parler", () => {
    const fin = situation('roi', ['passer', 'passer'], 'ia');
    expect(() => decisionIa(fin, STRATEGIE_NASH, hasardCrypto)).toThrow();
    expect(() => decisionIa(situation('roi', [], 'joueur'), STRATEGIE_NASH, hasardCrypto)).toThrow();
  });

  it('refuse une carte hors du jeu de Kuhn', () => {
    expect(() => decisionIa(situation('as', [], 'ia'), STRATEGIE_NASH, hasardCrypto)).toThrow(/as-pique/);
  });
});
