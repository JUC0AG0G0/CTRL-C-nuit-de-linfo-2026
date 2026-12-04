import { describe, expect, it } from 'vitest';
import { carteDepuisCode, paquetComplet } from '../../commun/cartes';
import { hasardSequence } from '../../commun/hasard';
import type { Carte, CodeCarte } from '../../types';
import {
  doubler,
  type EtatBlackjack,
  nouvelleMain,
  nouvelleMainDepuisPaquet,
  peutDoubler,
  rester,
  tirer,
  valeurMain,
} from './blackjack.regles';

function paquet(...codes: CodeCarte[]): Carte[] {
  return codes.map(carteDepuisCode);
}

function codes(cartes: readonly Carte[]): CodeCarte[] {
  return cartes.map((c) => c.code);
}

describe('valeurMain', () => {
  it.each<[CodeCarte[], number, boolean]>([
    [['10-pique', '7-coeur'], 17, false],
    [['as-pique', '6-coeur'], 17, true],
    [['as-pique', 'as-coeur', '9-trefle'], 21, true],
    [['as-pique', '9-coeur', '5-trefle'], 15, false],
    [['roi-pique', 'dame-coeur'], 20, false],
  ])('valeurMain(%j) = %i (soft %s)', (main, total, soft) => {
    expect(valeurMain(paquet(...main))).toEqual({ total, soft });
  });
});

describe('nouvelleMain', () => {
  it('distribue joueur, croupier, joueur, croupier caché', () => {
    const e = nouvelleMainDepuisPaquet(10, paquet('10-pique', '9-coeur', '6-trefle', '7-carreau', '5-pique'));
    expect(codes(e.joueur)).toEqual(['10-pique', '6-trefle']);
    expect(codes(e.croupier)).toEqual(['9-coeur', '7-carreau']);
    expect(e.paquet).toHaveLength(1);
    expect([e.statut, e.resultat, e.gain, e.mise, e.aDouble]).toEqual(['tour-joueur', null, 0, 10, false]);
    expect(e.decisions).toEqual([]);
  });

  it('mélange un paquet complet avec le hasard reçu', () => {
    const e = nouvelleMain(10, hasardSequence([0.3, 0.7, 0.1]));
    const toutes = [...e.joueur, ...e.croupier, ...e.paquet];
    expect(toutes).toHaveLength(52);
    expect(new Set(codes(toutes))).toEqual(new Set(codes(paquetComplet())));
  });

  it('paie un blackjack naturel 3 pour 2, arrondi vers le bas', () => {
    const e = nouvelleMainDepuisPaquet(5, paquet('as-pique', '9-coeur', 'roi-trefle', '7-carreau'));
    expect([e.statut, e.resultat, e.gain]).toEqual(['terminee', 'blackjack', 12]);
  });

  it('égalité si les deux ont un blackjack naturel', () => {
    const e = nouvelleMainDepuisPaquet(10, paquet('as-pique', 'as-coeur', 'roi-trefle', 'dame-carreau'));
    expect([e.statut, e.resultat, e.gain]).toEqual(['terminee', 'egalite', 10]);
  });

  it('défaite immédiate si seul le croupier a un blackjack naturel', () => {
    const e = nouvelleMainDepuisPaquet(10, paquet('9-pique', 'as-coeur', 'roi-trefle', 'dame-carreau'));
    expect([e.statut, e.resultat, e.gain]).toEqual(['terminee', 'defaite', 0]);
  });
});

describe('tirer', () => {
  it('ajoute la carte du dessus du paquet à la main du joueur', () => {
    const e = tirer(nouvelleMainDepuisPaquet(10, paquet('5-pique', '9-coeur', '6-trefle', '7-carreau', '3-pique', '2-coeur')));
    expect(codes(e.joueur)).toEqual(['5-pique', '6-trefle', '3-pique']);
    expect(codes(e.paquet)).toEqual(['2-coeur']);
    expect(e.statut).toBe('tour-joueur');
  });

  it('tirer au-delà de 21 termine la manche en défaite sans faire jouer le croupier', () => {
    const e = tirer(nouvelleMainDepuisPaquet(10, paquet('10-pique', '6-coeur', '6-trefle', '7-carreau', 'roi-pique', '5-coeur')));
    expect([e.statut, e.resultat, e.gain]).toEqual(['terminee', 'defaite', 0]);
    expect(e.croupier).toHaveLength(2);
    expect(codes(e.paquet)).toEqual(['5-coeur']);
  });

  it('termine le tour du joueur à 21 : le croupier joue', () => {
    // joueur 10 + 6 + 5 = 21 ; croupier 9 + 7 = 16, tire le 2 → 18
    const e = tirer(nouvelleMainDepuisPaquet(10, paquet('10-pique', '9-coeur', '6-trefle', '7-carreau', '5-pique', '2-coeur')));
    expect(codes(e.croupier)).toEqual(['9-coeur', '7-carreau', '2-coeur']);
    expect([e.statut, e.resultat, e.gain]).toEqual(['terminee', 'victoire', 20]);
  });
});

describe('rester', () => {
  it('le croupier tire sous 17 et reste sur un 17 soft', () => {
    // joueur 10 + 8 ; croupier 6 + as (17 soft) : il ne tire pas
    const e = rester(nouvelleMainDepuisPaquet(10, paquet('10-pique', '6-coeur', '8-trefle', 'as-carreau', '5-pique')));
    expect(e.croupier).toHaveLength(2);
    expect([e.statut, e.resultat, e.gain]).toEqual(['terminee', 'victoire', 20]);
  });

  it('le croupier tire tant qu\'il est sous 17', () => {
    // croupier 2 + 3 = 5, tire 4 (9), 5 (14), 6 (20)
    const e = rester(
      nouvelleMainDepuisPaquet(10, paquet('10-pique', '2-coeur', '8-trefle', '3-carreau', '4-pique', '5-pique', '6-pique')),
    );
    expect(valeurMain(e.croupier).total).toBe(20);
    expect([e.resultat, e.gain]).toEqual(['defaite', 0]);
  });

  it('victoire si le croupier dépasse 21', () => {
    // croupier 10 + 6 = 16, tire le roi → 26
    const e = rester(nouvelleMainDepuisPaquet(10, paquet('10-pique', '10-coeur', '2-trefle', '6-carreau', 'roi-pique')));
    expect([e.resultat, e.gain]).toEqual(['victoire', 20]);
  });

  it('égalité à totaux égaux : la mise est rendue', () => {
    const e = rester(nouvelleMainDepuisPaquet(10, paquet('10-pique', '10-coeur', '8-trefle', '8-carreau')));
    expect([e.resultat, e.gain]).toEqual(['egalite', 10]);
  });
});

describe('doubler', () => {
  it('doubler double la mise, donne exactement une carte, puis fait jouer le croupier', () => {
    // joueur 5 + 6 = 11, double et reçoit 10 → 21 ; croupier 10 + 7 = 17, reste
    const depart = nouvelleMainDepuisPaquet(10, paquet('5-pique', '10-coeur', '6-trefle', '7-carreau', '10-pique', '9-coeur'));
    expect(peutDoubler(depart)).toBe(true);
    const e = doubler(depart);
    expect(codes(e.joueur)).toEqual(['5-pique', '6-trefle', '10-pique']);
    expect([e.mise, e.aDouble, e.statut, e.resultat, e.gain]).toEqual([20, true, 'terminee', 'victoire', 40]);
    expect(codes(e.paquet)).toEqual(['9-coeur']);
  });

  it('doubler au-delà de 21 perd la mise doublée sans faire jouer le croupier', () => {
    const e = doubler(nouvelleMainDepuisPaquet(10, paquet('10-pique', '6-coeur', '2-trefle', '7-carreau', 'roi-pique', '5-coeur')));
    expect([e.mise, e.statut, e.resultat, e.gain]).toEqual([20, 'terminee', 'defaite', 0]);
    expect(e.croupier).toHaveLength(2);
  });

  it('refuse de doubler avec 3 cartes', () => {
    const aTroisCartes = tirer(nouvelleMainDepuisPaquet(10, paquet('2-pique', '9-coeur', '3-trefle', '7-carreau', '4-pique')));
    expect(peutDoubler(aTroisCartes)).toBe(false);
    expect(() => doubler(aTroisCartes)).toThrow();
  });

  it('refuse de doubler une manche terminée', () => {
    const terminee = nouvelleMainDepuisPaquet(5, paquet('as-pique', '9-coeur', 'roi-trefle', '7-carreau'));
    expect(peutDoubler(terminee)).toBe(false);
  });
});

describe('decisions et manche terminée', () => {
  it('enregistre la main avant l\'action dans decisions', () => {
    const depart = nouvelleMainDepuisPaquet(10, paquet('2-pique', '9-coeur', '3-trefle', '7-carreau', '4-pique', '10-coeur'));
    const e = rester(tirer(depart));
    expect(e.decisions).toEqual([
      { action: 'tirer', main: ['2-pique', '3-trefle'], carteCroupier: '9-coeur' },
      { action: 'rester', main: ['2-pique', '3-trefle', '4-pique'], carteCroupier: '9-coeur' },
    ]);
  });

  it('une action sur une manche terminée ne change rien', () => {
    const terminee: EtatBlackjack = nouvelleMainDepuisPaquet(5, paquet('as-pique', '9-coeur', 'roi-trefle', '7-carreau', '2-pique'));
    expect(tirer(terminee)).toBe(terminee);
    expect(rester(terminee)).toBe(terminee);
  });
});
