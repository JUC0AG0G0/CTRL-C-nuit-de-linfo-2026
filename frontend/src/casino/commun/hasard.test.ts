import { describe, expect, it } from 'vitest';
import { hasardCrypto, hasardSequence, melanger } from './hasard';

describe('hasardCrypto', () => {
  it('entier reste dans [0, max[ et couvre toutes les valeurs', () => {
    const vus = new Set(Array.from({ length: 600 }, () => hasardCrypto.entier(6)));
    expect([...vus].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('entier(1) renvoie toujours 0', () => {
    expect(Array.from({ length: 20 }, () => hasardCrypto.entier(1))).toEqual(Array(20).fill(0));
  });

  it('reel reste dans [0, 1[ sur 3 000 tirages, qui rechargent le tampon plusieurs fois', () => {
    const tirages = Array.from({ length: 3000 }, () => hasardCrypto.reel());
    expect(tirages.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(new Set(tirages).size).toBeGreaterThan(2900);
  });

  it('rejette les tirages biaisés quand la borne approche 2^32', () => {
    // Avec max = 2^31 + 1, près d'un tirage sur deux dépasse le dernier multiple de max et doit être rejeté
    const max = 2 ** 31 + 1;
    const tirages = Array.from({ length: 50 }, () => hasardCrypto.entier(max));
    expect(tirages.every((x) => Number.isInteger(x) && x >= 0 && x < max)).toBe(true);
  });

  it('refuse une borne qui ne désigne aucun entier', () => {
    expect(() => hasardCrypto.entier(0)).toThrow(RangeError);
    expect(() => hasardCrypto.entier(2.5)).toThrow(RangeError);
  });
});

describe('melanger', () => {
  it("renvoie une permutation et ne modifie pas l'entrée", () => {
    const entree = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
    const sortie = melanger(entree, hasardCrypto);
    expect(sortie).not.toBe(entree);
    expect([...sortie].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(entree).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('est déterministe avec hasardSequence', () => {
    // i=2 : j=0, échange → [3,2,1] ; i=1 : j=0, échange → [2,3,1]
    expect(melanger([1, 2, 3], hasardSequence([0]))).toEqual([2, 3, 1]);
  });
});

describe('hasardSequence', () => {
  it('boucle sur ses valeurs', () => {
    const hasard = hasardSequence([0.1, 0.5]);
    expect([hasard.reel(), hasard.reel(), hasard.reel()]).toEqual([0.1, 0.5, 0.1]);
  });

  it('calcule entier(max) à partir de reel()', () => {
    const hasard = hasardSequence([0.5, 0.99]);
    expect([hasard.entier(10), hasard.entier(10)]).toEqual([5, 9]);
  });

  it('refuse une séquence vide', () => {
    expect(() => hasardSequence([])).toThrow('hasardSequence');
  });
});
