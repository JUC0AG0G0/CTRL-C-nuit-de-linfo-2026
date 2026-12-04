import { describe, expect, it } from 'vitest';
import { carteDepuisCode } from '../../commun/cartes';
import type { CodeCarte } from '../../types';
import { type Conseil, strategieDeBase } from './blackjack.strategie';

const cartes = (...codes: CodeCarte[]) => codes.map(carteDepuisCode);

describe('strategieDeBase', () => {
  it.each<[CodeCarte[], CodeCarte, Conseil]>([
    [['10-pique', '6-coeur'], '10-trefle', 'tirer'],
    [['10-pique', '6-coeur'], '6-trefle', 'rester'],
    [['6-pique', '5-coeur'], 'as-trefle', 'doubler'],
    [['as-pique', '7-coeur'], '9-trefle', 'tirer'],
    [['as-pique', '7-coeur'], '4-trefle', 'doubler'],
    [['as-pique', '7-coeur'], 'as-trefle', 'rester'],
    [['8-pique', '4-coeur'], '3-trefle', 'tirer'],
    [['as-pique', 'as-coeur'], '6-trefle', 'tirer'],
  ])('%j contre %s → %s', (main, croupier, conseil) => {
    expect(strategieDeBase(cartes(...main), carteDepuisCode(croupier))).toBe(conseil);
  });

  it.each<[CodeCarte[], CodeCarte, Conseil]>([
    [['2-pique', '3-coeur'], 'roi-trefle', 'tirer'], // dur 5, sous la table
    [['8-pique', '4-coeur'], '5-trefle', 'rester'], // dur 12 contre 5
    [['10-pique', '9-coeur'], 'as-trefle', 'rester'], // dur 19, au-dessus de la table
    [['as-pique', '8-coeur'], '6-trefle', 'doubler'], // soft 19 contre 6
    [['as-pique', '9-coeur'], '6-trefle', 'rester'], // soft 20
    [['as-pique', '4-coeur'], '5-trefle', 'doubler'], // soft 15 contre 5
  ])('bords de table : %j contre %s → %s', (main, croupier, conseil) => {
    expect(strategieDeBase(cartes(...main), carteDepuisCode(croupier))).toBe(conseil);
  });

  it('avec 3 cartes, « doubler » devient « tirer », sauf soft 18 qui devient « rester »', () => {
    expect(strategieDeBase(cartes('2-pique', '3-coeur', '6-trefle'), carteDepuisCode('6-carreau'))).toBe('tirer');
    expect(strategieDeBase(cartes('as-pique', '3-coeur', '4-trefle'), carteDepuisCode('4-carreau'))).toBe('rester');
  });
});
