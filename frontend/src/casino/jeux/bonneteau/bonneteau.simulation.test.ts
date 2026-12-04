import { describe, expect, it } from 'vitest';
import { hasardCrypto, hasardSequence } from '../../commun/hasard';
import { simuler } from './bonneteau.simulation';

describe('simuler', () => {
  it('la simulation donne environ 2/3 en changeant et 1/3 en gardant', () => {
    const r = simuler(3000, hasardCrypto);
    expect(r.parties).toBe(3000);
    expect(r.victoiresChanger / 3000).toBeGreaterThan(0.63);
    expect(r.victoiresGarder / 3000).toBeLessThan(0.37);
    // exactement une des deux stratégies gagne chaque partie
    expect(r.victoiresGarder + r.victoiresChanger).toBe(3000);
  });

  it('rejoue les vraies règles : garder gagne quand le premier choix tombe sur la carte', () => {
    // carte n° 0, position 0, premier choix 0, gobelet soulevé tiré au hasard : garder gagne toujours
    expect(simuler(10, hasardSequence([0]))).toEqual({ parties: 10, victoiresGarder: 10, victoiresChanger: 0 });
  });

  it('ne simule rien pour 0 partie', () => {
    expect(simuler(0, hasardCrypto)).toEqual({ parties: 0, victoiresGarder: 0, victoiresChanger: 0 });
  });
});
