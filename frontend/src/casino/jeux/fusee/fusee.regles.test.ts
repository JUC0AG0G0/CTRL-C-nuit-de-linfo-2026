import { describe, expect, it } from 'vitest';
import { hasardCrypto, hasardSequence } from '../../commun/hasard';
import {
  arrondi2Bas,
  decoller,
  type EtatFusee,
  encaisser,
  exploser,
  multiplicateur,
  tirerExplosion,
} from './fusee.regles';

function enVol(mise: number, explosion: number): EtatFusee {
  return { mise, explosion, statut: 'en-vol', multiplicateurEncaisse: null, gain: 0 };
}

describe('arrondi2Bas', () => {
  it('tronque au centième', () => expect(arrondi2Bas(1.239)).toBe(1.23));

  it('corrige les erreurs de virgule flottante', () => {
    // 1.15 * 100 vaut 114.99999999999999 en JS
    expect(arrondi2Bas(1.15)).toBe(1.15);
  });
});

describe('tirerExplosion', () => {
  it.each([
    [0, 1],
    [0.5, 1.98],
    [0.9, 9.9],
    [0.999, 100],
  ])('U = %f → explosion à %f', (u, attendu) => {
    expect(tirerExplosion(hasardSequence([u]))).toBe(attendu);
  });

  it('respecte P(explosion ≥ m) ≈ 0,99 / m', () => {
    const tirages = 10_000;
    let auMoinsDeux = 0;
    for (let i = 0; i < tirages; i++) {
      if (tirerExplosion(hasardCrypto) >= 2) auMoinsDeux++;
    }
    // attendu 0,495 ; écart type 0,005 : les bornes sont à 5 écarts types
    expect(auMoinsDeux / tirages).toBeGreaterThan(0.47);
    expect(auMoinsDeux / tirages).toBeLessThan(0.52);
  });
});

describe('multiplicateur', () => {
  it('vaut 1 au décollage et double en environ 11,5 s', () => {
    expect(multiplicateur(0)).toBe(1);
    expect(multiplicateur(11.56)).toBeCloseTo(2, 1);
  });

  it('croît avec le temps', () => {
    expect(multiplicateur(5)).toBeLessThan(multiplicateur(6));
  });
});

describe('decoller', () => {
  it('met la fusée en vol', () => {
    expect(decoller(10, hasardSequence([0.5]))).toEqual(enVol(10, 1.98));
  });

  it('termine tout de suite sur une explosion à 1.00', () => {
    const etat = decoller(10, hasardSequence([0]));
    expect(etat.statut).toBe('explose');
    expect(etat.gain).toBe(0);
  });
});

describe('encaisser', () => {
  it("sous le point d'explosion, crédite floor(mise × m)", () => {
    expect(encaisser(enVol(10, 3), 1.57)).toEqual({
      mise: 10,
      explosion: 3,
      statut: 'encaisse',
      multiplicateurEncaisse: 1.57,
      gain: 15,
    });
  });

  it('ne perd pas un token sur une erreur de virgule flottante', () => {
    // 100 * 1.15 vaut 114.99999999999999 en JS
    expect(encaisser(enVol(100, 3), 1.15).gain).toBe(115);
  });

  it("au point d'explosion exact, fait perdre", () => {
    const etat = encaisser(enVol(10, 1.5), 1.5);
    expect(etat.statut).toBe('explose');
    expect(etat.gain).toBe(0);
    expect(etat.multiplicateurEncaisse).toBeNull();
  });

  it("n'encaisse pas deux fois", () => {
    const encaisse = encaisser(enVol(10, 3), 1.2);
    expect(encaisser(encaisse, 2)).toBe(encaisse);
  });
});

describe('exploser', () => {
  it('fait perdre la mise', () => {
    expect(exploser(enVol(10, 2))).toEqual({ ...enVol(10, 2), statut: 'explose' });
  });

  it('ne touche pas une manche déjà encaissée', () => {
    const encaisse = encaisser(enVol(10, 3), 1.2);
    expect(exploser(encaisse)).toBe(encaisse);
  });
});
