import { describe, expect, it } from 'vitest';
import { binomialeAuMoins } from './probabilites';

describe('binomialeAuMoins', () => {
  it('P(Bin(5, 1/6) ≥ 1) = 1 − (5/6)^5', () => expect(binomialeAuMoins(5, 1 / 6, 1)).toBeCloseTo(0.5981, 4));

  it('P(Bin(5, 1/6) ≥ 2) = 1526 / 7776', () => expect(binomialeAuMoins(5, 1 / 6, 2)).toBeCloseTo(0.1962, 4));

  it('P(Bin(10, 1/2) ≥ 10) = 1 / 1024', () => expect(binomialeAuMoins(10, 1 / 2, 10)).toBeCloseTo(1 / 1024, 10));

  it.each([
    [0, 1],
    [-2, 1],
    [6, 0],
  ])('bornes : k = %i → %f', (k, p) => expect(binomialeAuMoins(5, 1 / 6, k)).toBe(p));
});
