import { expect, it } from 'vitest';
import { estMarine, surpriseEnMer } from './surprises';

it('réserve les surprises à deux zones de haute mer', () => {
  expect(surpriseEnMer(-142, -13)).toBe('kraken');
  expect(surpriseEnMer(-35, 7)).toBe('baleine');
  expect(surpriseEnMer(-43, -19)).toBeUndefined();
  expect(surpriseEnMer(80, -35)).toBeUndefined();
});

it('ne cache sous la mer que le kraken et la baleine', () => {
  expect(estMarine('kraken')).toBe(true);
  expect(estMarine('baleine')).toBe(true);
  expect(estMarine('astronaute')).toBe(false);
  expect(estMarine('soleil')).toBe(false);
});
