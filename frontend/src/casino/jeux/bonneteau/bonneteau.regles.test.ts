import { describe, expect, it } from 'vitest';
import { hasardCrypto, hasardSequence } from '../../commun/hasard';
import { paquetComplet } from '../../commun/cartes';
import { choisir, decider, doubler, type EtatBonneteau, type Gobelet, peutDoubler, placer } from './bonneteau.regles';

const GOBELETS: readonly Gobelet[] = [0, 1, 2];

/** Une partie placée, avec la carte sous le gobelet voulu. */
function partie(position: Gobelet, mise = 10): EtatBonneteau {
  return { ...placer(mise, hasardSequence([0, 0])), position };
}

/** Une partie à la décision : carte sous `position`, premier choix `choix`. */
function aLaDecision(position: Gobelet, choix: Gobelet, u = 0): EtatBonneteau {
  return choisir(partie(position), choix, hasardSequence([u]));
}

describe('placer', () => {
  it('tire une carte du paquet, puis sa position', () => {
    const etat = placer(10, hasardSequence([0.99, 0.9]));
    expect(etat.carte).toEqual(paquetComplet()[51]);
    expect(etat).toMatchObject({
      position: 2,
      mise: 10,
      aDouble: false,
      choix: null,
      souleve: null,
      statut: 'choix',
    });
  });
});

describe('choisir', () => {
  it('ne soulève jamais le gobelet choisi ni celui de la carte', () => {
    for (const position of GOBELETS)
      for (const choix of GOBELETS)
        for (const u of [0, 0.9]) {
          const etat = aLaDecision(position, choix, u);
          expect(etat.statut).toBe('decision');
          expect(etat.choix).toBe(choix);
          expect([choix, position]).not.toContain(etat.souleve);
        }
  });

  it('soulève au hasard un des deux gobelets vides quand le premier choix est bon', () => {
    expect(aLaDecision(1, 1, 0).souleve).toBe(0);
    expect(aLaDecision(1, 1, 0.9).souleve).toBe(2);
  });

  it('ne fait rien hors de la phase de choix', () => {
    const etat = aLaDecision(2, 0);
    expect(choisir(etat, 1, hasardSequence([0]))).toBe(etat);
  });
});

describe('decider', () => {
  it('changer gagne quand le premier choix était faux', () => {
    const etat = aLaDecision(2, 0);
    expect(etat.souleve).toBe(1);
    expect(decider(etat, 'changer')).toMatchObject({
      statut: 'terminee',
      decision: 'changer',
      gagne: true,
      gain: 20,
    });
  });

  it('garder gagne quand le premier choix était bon', () => {
    expect(decider(aLaDecision(1, 1), 'garder')).toMatchObject({
      gagne: true,
      gain: 20,
    });
    expect(decider(aLaDecision(1, 1), 'changer')).toMatchObject({
      gagne: false,
      gain: 0,
    });
  });

  it('ne décide qu’une fois, et seulement après le choix', () => {
    const avantChoix = partie(0);
    expect(decider(avantChoix, 'garder')).toBe(avantChoix);
    const terminee = decider(aLaDecision(2, 0), 'changer');
    expect(decider(terminee, 'garder')).toBe(terminee);
  });
});

describe('doubler', () => {
  it('double la mise une seule fois, et seulement à la décision', () => {
    const avantChoix = partie(0);
    expect(peutDoubler(avantChoix)).toBe(false);
    expect(doubler(avantChoix)).toBe(avantChoix);

    const double = doubler(aLaDecision(2, 0));
    expect(double).toMatchObject({ mise: 20, aDouble: true });
    expect(peutDoubler(double)).toBe(false);
    expect(doubler(double)).toBe(double);
    expect(decider(double, 'changer').gain).toBe(40);
  });
});

describe('probabilités', () => {
  it('changer gagne environ 2 fois sur 3', () => {
    const parties = 3000;
    let victoires = 0;
    for (let i = 0; i < parties; i++) {
      const etat = choisir(placer(10, hasardCrypto), hasardCrypto.entier(3) as Gobelet, hasardCrypto);
      if (decider(etat, 'changer').gagne) victoires++;
    }
    expect(victoires / parties).toBeGreaterThan(0.63);
    expect(victoires / parties).toBeLessThan(0.7);
  });
});
