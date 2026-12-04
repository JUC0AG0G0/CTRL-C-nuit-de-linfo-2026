import { describe, expect, it } from 'vitest';
import { carteDepuisCode } from '../../commun/cartes';
import type { CodeCarte } from '../../types';
import { coachBlackjack } from './blackjack.coach';

const m = (...codes: CodeCarte[]) => codes.map(carteDepuisCode);
const c = carteDepuisCode;

describe('coachBlackjack', () => {
  it('alerte quand on tire à 50 % de risque ou plus', () => {
    const message = coachBlackjack({ action: 'tirer', main: m('10-pique', '6-coeur'), carteCroupier: c('10-trefle'), risque: 0.62 });
    expect(message).toEqual({
      code: 'risque-eleve',
      message: 'Tu as tiré à 16 avec 62\u00a0% de risque de dépasser 21.',
    });
  });

  it("signale qu'on reste sans aucun risque", () => {
    const message = coachBlackjack({ action: 'rester', main: m('as-pique', '6-coeur'), carteCroupier: c('10-trefle'), risque: 0 });
    expect(message?.code).toBe('rester-sans-risque');
    expect(message?.message).toContain('aucune carte ne pouvait te faire dépasser 21 (risque 0\u00a0%)');
  });

  it('cite la stratégie optimale', () => {
    const message = coachBlackjack({ action: 'rester', main: m('10-pique', '6-coeur'), carteCroupier: c('10-trefle'), risque: 0.4 });
    expect(message).toEqual({
      code: 'hors-strategie',
      message: 'Avec 16 contre 10 de trèfle, la stratégie optimale était de tirer, pas de rester.',
    });
  });

  it('accepte « doubler » quand la stratégie le conseille', () => {
    expect(coachBlackjack({ action: 'doubler', main: m('6-pique', '5-coeur'), carteCroupier: c('6-trefle'), risque: 0 })).toBeNull();
  });

  it('renvoie null pour une décision conforme et peu risquée', () => {
    expect(coachBlackjack({ action: 'tirer', main: m('10-pique', '2-coeur'), carteCroupier: c('9-trefle'), risque: 0.3 })).toBeNull();
  });

  it("donne la priorité au risque élevé sur l'écart à la stratégie", () => {
    // tirer à 16 contre 6 : hors stratégie (rester), mais le risque passe d'abord
    const message = coachBlackjack({ action: 'tirer', main: m('10-pique', '6-coeur'), carteCroupier: c('6-trefle'), risque: 0.5 });
    expect(message?.code).toBe('risque-eleve');
  });
});
