import { describe, expect, it } from 'vitest';
import type { ResumeManche } from '../../types';
import {
  coachApresManche,
  coachBilan,
  coachGardeRepetee,
  lireDecisionsBonneteau,
  tauxVictoire,
} from './bonneteau.coach';

const manche = (decisions: unknown): ResumeManche => ({
  mise: 5,
  gain: 0,
  decisions,
  termineeLe: '2026-12-04T20:00:00.000Z',
});
const changerGagne = manche({ decision: 'changer', gagne: true, aDouble: false });
const changerPerdu = manche({ decision: 'changer', gagne: false, aDouble: true });
const garde = manche({ decision: 'garder', gagne: false, aDouble: false });
const gardes = (n: number) => Array.from({ length: n }, () => garde);
const illisibles = [
  manche(null),
  manche({ decision: 'peut-etre', gagne: true, aDouble: false }),
  manche({ decision: 'garder' }),
];

describe('lireDecisionsBonneteau', () => {
  it('lit une manche valide et rejette une manche modifiée à la main', () => {
    expect(lireDecisionsBonneteau(changerGagne)).toEqual({ decision: 'changer', gagne: true, aDouble: false });
    for (const m of illisibles) expect(lireDecisionsBonneteau(m)).toBeNull();
    expect(lireDecisionsBonneteau(null as unknown as ResumeManche)).toBeNull();
  });
});

describe('tauxVictoire', () => {
  it('calcule les taux de victoire en gardant et en changeant', () => {
    expect(tauxVictoire([changerGagne, changerPerdu, garde])).toEqual({
      changer: { parties: 2, victoires: 1 },
      garder: { parties: 1, victoires: 0 },
    });
  });

  it('ignore les manches illisibles', () => {
    expect(tauxVictoire([...illisibles, changerGagne])).toEqual({
      changer: { parties: 1, victoires: 1 },
      garder: { parties: 0, victoires: 0 },
    });
  });
});

describe('coachGardeRepetee', () => {
  it('alerte après 4 « garder » de suite', () => {
    expect(coachGardeRepetee(gardes(3))).toBeNull();
    expect(coachGardeRepetee(gardes(4))?.code).toBe('garde-repetee');
    expect(coachGardeRepetee([changerGagne, ...gardes(6)])?.message).toMatch(
      /^Tu as gardé ton gobelet 4 fois de suite\./,
    );
  });

  it('ne dit rien si un « changer » coupe la série', () => {
    expect(coachGardeRepetee([...gardes(3), changerPerdu, garde])).toBeNull();
  });

  it('saute les manches illisibles sans couper la série', () => {
    expect(coachGardeRepetee([garde, garde, ...illisibles, garde, garde])?.code).toBe('garde-repetee');
  });
});

describe('coachBilan', () => {
  it('donne les deux taux et explique pourquoi changer gagne 2 fois sur 3', () => {
    const changes = [changerGagne, changerGagne, changerGagne, changerGagne, changerPerdu, changerPerdu];
    const { code, message } = coachBilan([...changes, garde]);
    expect(code).toBe('bilan');
    expect(message).toMatch(
      /^En changeant : 4 victoires sur 6 \(67\u00a0%\)\. En gardant : 0 victoire sur 1 \(0\u00a0%\)\./,
    );
    expect(message).toContain('changer tombe forcément sur la carte');
  });

  it('écrit « pas encore joué » sans partie en gardant, jamais NaN', () => {
    const { message } = coachBilan([changerGagne]);
    expect(message).toContain('En changeant : 1 victoire sur 1 (100\u00a0%). En gardant : pas encore joué.');
    expect(message).not.toContain('NaN');
  });
});

describe('coachApresManche', () => {
  it('donne le bilan toutes les 5 manches de la visite seulement', () => {
    expect(coachApresManche([changerGagne], 4)).toBeNull();
    expect(coachApresManche([changerGagne], 5)?.code).toBe('bilan');
    expect(coachApresManche([changerGagne], 10)?.code).toBe('bilan');
  });

  it("l'alerte passe avant le bilan", () => {
    expect(coachApresManche(gardes(4), 5)?.code).toBe('garde-repetee');
    expect(coachApresManche(gardes(4), 3)?.code).toBe('garde-repetee');
  });
});
