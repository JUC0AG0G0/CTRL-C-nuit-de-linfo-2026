import { describe, expect, it } from 'vitest';
import type { ResumeManche } from '../../types';
import { vol } from '../../test/volsFusee';
import { courbesBilan, estVolDeBilan, gainBot, manchesFusee } from './fusee.bilan';

describe('gainBot', () => {
  it("encaisse ×1.5 si l'explosion est au-dessus, perd sinon", () => {
    expect(gainBot(10, 2)).toBe(15);
    expect(gainBot(10, 1.5)).toBe(0);
    expect(gainBot(10, 1)).toBe(0);
  });
});

describe('manchesFusee', () => {
  it('ignore les manches illisibles', () => {
    const lisible = vol(2, 1.8);
    const illisibles: unknown[] = [
      null,
      'vol',
      { ...lisible, decisions: 'x' },
      { ...lisible, decisions: null },
      { ...lisible, decisions: { multiplicateurEncaisse: null } },
      { ...lisible, decisions: { explosion: 2, multiplicateurEncaisse: '1.5' } },
      { ...lisible, mise: '10' },
      { ...lisible, gain: Number.NaN },
    ];
    expect(manchesFusee([...illisibles, lisible])).toEqual([lisible]);
  });
});

describe('courbesBilan', () => {
  it('cumule les gains nets du joueur et du bot sur les mêmes vols', () => {
    expect(courbesBilan([vol(2, 1.8), vol(1.2, null)])).toEqual([
      { vol: 1, joueur: 8, bot: 5 },
      { vol: 2, joueur: -2, bot: -5 },
    ]);
  });

  it('ne garde que les manches lisibles', () => {
    expect(courbesBilan([{ decisions: 'x' } as unknown as ResumeManche, vol(2, 1.8)])).toEqual([{ vol: 1, joueur: 8, bot: 5 }]);
  });

  it('renvoie une liste vide sans vol', () => {
    expect(courbesBilan([])).toEqual([]);
  });
});

describe('estVolDeBilan', () => {
  it('vaut vrai tous les 10 vols, jamais avant le premier', () => {
    expect([0, 1, 9, 10, 11, 20].map(estVolDeBilan)).toEqual([false, false, false, true, false, true]);
  });
});
