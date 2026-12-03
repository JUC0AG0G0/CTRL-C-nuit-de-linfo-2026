import { expect, it } from 'vitest';
import { surpriseEnMer } from './surprises';

it('réserve les surprises à deux zones de haute mer', () => {
  expect(surpriseEnMer(-142, -13)).toBe('kraken');
  expect(surpriseEnMer(-35, 7)).toBe('baleine');
  expect(surpriseEnMer(-43, -19)).toBeUndefined();
  expect(surpriseEnMer(80, -35)).toBeUndefined();
});
