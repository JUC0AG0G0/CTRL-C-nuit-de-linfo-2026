import { expect, it } from 'vitest';
import { estMarine, surpriseEnMer } from './surprises';

it('cache le kraken dans tout le Pacifique', () => {
  expect(surpriseEnMer(-142, -13)).toBe('kraken');
  expect(surpriseEnMer(170, 0)).toBe('kraken');
  expect(surpriseEnMer(-100, 15)).toBe('kraken');
  expect(surpriseEnMer(-82, -20)).toBe('kraken');
});

it('cache la baleine dans tout l’Atlantique', () => {
  expect(surpriseEnMer(-35, 7)).toBe('baleine');
  expect(surpriseEnMer(-30, 45)).toBe('baleine');
  expect(surpriseEnMer(-30, -40)).toBe('baleine');
  expect(surpriseEnMer(-92, 25)).toBe('baleine');
});

it('ne cache rien sur les terres ni dans l’océan Indien', () => {
  expect(surpriseEnMer(20, 10)).toBeUndefined();
  expect(surpriseEnMer(-60, -10)).toBeUndefined();
  expect(surpriseEnMer(80, -35)).toBeUndefined();
});

it('ne cache sous la mer que le kraken et la baleine', () => {
  expect(estMarine('kraken')).toBe(true);
  expect(estMarine('baleine')).toBe(true);
  expect(estMarine('astronaute')).toBe(false);
  expect(estMarine('soleil')).toBe(false);
});
