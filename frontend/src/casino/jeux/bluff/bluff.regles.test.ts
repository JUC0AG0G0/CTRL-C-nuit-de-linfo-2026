import { describe, expect, it } from 'vitest';
import { carteDepuisCode as c } from '../../commun/cartes';
import { hasardCrypto } from '../../commun/hasard';
import {
  type ActionBluff,
  actionsPossibles,
  aQuiDeParler,
  decisionsDe,
  distribuer,
  distribuerDepuis,
  jouer,
  versementsJoueur,
} from './bluff.regles';

/** Joue les actions en alternant les acteurs, à partir de celui qui parle. */
function jouerTout(actions: readonly ActionBluff[], etat = distribuerDepuis(c('dame-coeur'), c('roi-pique'), 'joueur')) {
  return actions.reduce((courant, action) => jouer(courant, aQuiDeParler(courant)!, action), etat);
}

describe('règles du Bluff', () => {
  it('distribue avec un pot de 2 unités, le premier acteur à parler', () => {
    const etat = distribuerDepuis(c('dame-coeur'), c('roi-pique'), 'ia');
    expect(etat).toMatchObject({ pot: 2, statut: 'en-cours', gagnant: null, abattage: false, actions: [] });
    expect(aQuiDeParler(etat)).toBe('ia');
    expect(actionsPossibles(etat)).toEqual(['passer', 'miser']);
  });

  it.each([
    [['passer', 'passer'], 'ia', true, 2],
    [['passer', 'miser', 'se-coucher'], 'ia', false, 3],
    [['passer', 'miser', 'suivre'], 'ia', true, 4],
    [['miser', 'se-coucher'], 'joueur', false, 3],
    [['miser', 'suivre'], 'ia', true, 4],
  ] as const)('séquence %j → gagnant %s, abattage %s, pot %i', (actions, gagnant, abattage, pot) => {
    // joueur premier, dame contre roi de l'IA
    const fin = jouerTout(actions);
    expect(fin).toMatchObject({ statut: 'terminee', gagnant, abattage, pot });
    expect(aQuiDeParler(fin)).toBeNull();
    expect(actionsPossibles(fin)).toEqual([]);
  });

  it('fait gagner la carte la plus forte à l’abattage', () => {
    const etat = distribuerDepuis(c('roi-coeur'), c('valet-pique'), 'ia');
    expect(jouerTout(['passer', 'passer'], etat).gagnant).toBe('joueur');
  });

  it('propose de suivre ou de se coucher face à une mise', () => {
    expect(actionsPossibles(jouerTout(['miser']))).toEqual(['se-coucher', 'suivre']);
    expect(actionsPossibles(jouerTout(['passer', 'miser']))).toEqual(['se-coucher', 'suivre']);
  });

  it("refuse l'action de l'acteur dont ce n'est pas le tour", () => {
    const etat = distribuerDepuis(c('dame-coeur'), c('roi-pique'), 'joueur');
    expect(jouer(etat, 'ia', 'miser')).toBe(etat);
  });

  it("refuse « suivre » quand personne n'a misé", () => {
    const etat = distribuerDepuis(c('dame-coeur'), c('roi-pique'), 'joueur');
    expect(jouer(etat, 'joueur', 'suivre')).toBe(etat);
  });

  it('ne change plus une manche terminée', () => {
    const fin = jouerTout(['passer', 'passer']);
    expect(jouer(fin, 'joueur', 'miser')).toBe(fin);
  });

  it('compte les versements du joueur : 1 + ses mises et suivis', () => {
    expect(versementsJoueur(jouerTout(['miser', 'suivre']))).toBe(2);
    expect(versementsJoueur(jouerTout(['passer', 'miser', 'suivre']))).toBe(2);
    expect(versementsJoueur(jouerTout(['passer', 'miser', 'se-coucher']))).toBe(1);
  });

  it('distribuer donne deux valeurs différentes parmi valet, dame, roi', () => {
    for (let i = 0; i < 200; i++) {
      const { carteJoueur, carteIa, premier } = distribuer('ia', hasardCrypto);
      expect(['valet', 'dame', 'roi']).toContain(carteJoueur.valeur);
      expect(['valet', 'dame', 'roi']).toContain(carteIa.valeur);
      expect(carteJoueur.valeur).not.toBe(carteIa.valeur);
      expect(premier).toBe('ia');
    }
  });

  it("résume la manche pour l'historique", () => {
    expect(decisionsDe(jouerTout(['miser', 'suivre']))).toEqual({
      premier: 'joueur',
      actions: [
        { acteur: 'joueur', action: 'miser' },
        { acteur: 'ia', action: 'suivre' },
      ],
      carteJoueur: 'dame-coeur',
      carteIa: 'roi-pique',
    });
  });
});
