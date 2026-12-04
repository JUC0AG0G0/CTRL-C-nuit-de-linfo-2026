import { describe, expect, it } from 'vitest';
import type { CodeCarte, ResumeManche } from '../../types';
import { adapter, lireDecisionsBluff, type StatistiquesBluff, statistiquesJoueur } from './bluff.adaptation';
import { STRATEGIE_NASH } from './bluff.ia';
import type { ActionBluff, Acteur, DecisionsBluff } from './bluff.regles';

/** Une manche lisible ; les actions s'écrivent « ia:miser », « joueur:se-coucher »… */
function manche(premier: Acteur, actions: string[], carteJoueur: CodeCarte = 'dame-coeur'): ResumeManche {
  const decisions: DecisionsBluff = {
    premier,
    actions: actions.map((a) => {
      const [acteur, action] = a.split(':') as [Acteur, ActionBluff];
      return { acteur, action };
    }),
    carteJoueur,
    carteIa: carteJoueur === 'roi-pique' ? 'valet-pique' : 'roi-pique',
  };
  return { mise: 5, gain: 0, decisions, termineeLe: '2026-12-04T00:00:00.000Z' };
}

const stats = (observations: number, couches: number, suivis: number): StatistiquesBluff => ({
  observations,
  couches,
  suivis,
  occasionsBluff: 0,
  bluffs: 0,
});

describe('statistiques du joueur au Bluff', () => {
  it("compte une observation quand le joueur répond à une mise de l'IA", () => {
    const manches = [
      manche('ia', ['ia:miser', 'joueur:se-coucher']),
      manche('joueur', ['joueur:passer', 'ia:miser', 'joueur:suivre']),
      manche('joueur', ['joueur:passer', 'ia:passer']),
    ];
    expect(statistiquesJoueur(manches)).toMatchObject({ observations: 2, couches: 1, suivis: 1 });
  });

  it('compte les bluffs du joueur avec le valet', () => {
    const manches = [
      manche('joueur', ['joueur:miser', 'ia:suivre'], 'valet-coeur'),
      manche('ia', ['ia:passer', 'joueur:passer'], 'valet-coeur'),
      // L'IA ouvre en misant : le joueur ne peut que suivre ou se coucher, pas bluffer
      manche('ia', ['ia:miser', 'joueur:se-coucher'], 'valet-coeur'),
      // Une mise avec le roi n'est pas un bluff
      manche('joueur', ['joueur:miser', 'ia:se-coucher'], 'roi-pique'),
    ];
    expect(statistiquesJoueur(manches)).toMatchObject({ occasionsBluff: 2, bluffs: 1 });
  });

  it('ignore les manches illisibles', () => {
    const valide = manche('ia', ['ia:miser', 'joueur:se-coucher']);
    const illisibles: unknown[] = [
      { mise: 5, gain: 0, decisions: 'x', termineeLe: '' },
      { mise: 5, gain: 0, termineeLe: '' },
      { ...valide, decisions: { ...(valide.decisions as object), actions: 'x' } },
      { ...valide, decisions: { ...(valide.decisions as object), actions: [{ acteur: 'ia', action: 'tricher' }] } },
      { ...valide, decisions: { ...(valide.decisions as object), actions: [null] } },
      { ...valide, decisions: { ...(valide.decisions as object), premier: 'croupier' } },
      { ...valide, decisions: { ...(valide.decisions as object), carteJoueur: 'as-pique' } },
      { ...valide, decisions: { ...(valide.decisions as object), carteIa: 'roi-etoile' } },
      { ...valide, decisions: { ...(valide.decisions as object), carteIa: 42 } },
      null,
    ];
    for (const illisible of illisibles) expect(lireDecisionsBluff(illisible as ResumeManche)).toBeNull();
    expect(statistiquesJoueur([...(illisibles as ResumeManche[]), valide]).observations).toBe(1);
    expect(lireDecisionsBluff(valide)).toEqual(valide.decisions);
  });

  it('renvoie des statistiques vides sans historique', () => {
    expect(statistiquesJoueur([])).toEqual({ observations: 0, couches: 0, suivis: 0, occasionsBluff: 0, bluffs: 0 });
  });
});

describe("adaptation de l'IA du Bluff", () => {
  it("reste à l'équilibre sous 10 observations", () => {
    expect(adapter(stats(9, 9, 0))).toEqual({ style: 'equilibre', strategie: STRATEGIE_NASH });
  });

  it('bluffe plus contre un joueur qui se couche plus de 60 % du temps', () => {
    expect(adapter(stats(10, 7, 3))).toEqual({ style: 'bluff-plus', strategie: { bluffPremier: 0.8, bluffSecond: 0.8 } });
  });

  it("reste à l'équilibre à exactement 60 % de couches", () => {
    expect(adapter(stats(10, 6, 4)).style).toBe('equilibre');
  });

  it('ne bluffe plus contre un joueur qui suit plus de 80 % du temps', () => {
    expect(adapter(stats(10, 1, 9))).toEqual({ style: 'bluff-jamais', strategie: { bluffPremier: 0, bluffSecond: 0 } });
  });

  it("reste à l'équilibre à exactement 80 % de suivis", () => {
    expect(adapter(stats(10, 2, 8)).style).toBe('equilibre');
  });
});
