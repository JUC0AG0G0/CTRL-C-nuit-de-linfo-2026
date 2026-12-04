import { describe, expect, it } from 'vitest';
import { adapter, type StatistiquesBluff } from './bluff.adaptation';
import { coachBluff } from './bluff.coach';

const stats = (observations: number, couches: number, suivis: number, occasionsBluff = 0, bluffs = 0): StatistiquesBluff => ({
  observations,
  couches,
  suivis,
  occasionsBluff,
  bluffs,
});

const coach = (s: StatistiquesBluff) => coachBluff(s, adapter(s));

describe('coach du Bluff', () => {
  it("annonce le nombre d'observations restantes sous l'échantillon minimal", () => {
    const { code, message } = coach(stats(4, 4, 0));
    expect(code).toBe('observation');
    expect(message).toContain('Encore 6');
    expect(message).toContain("J'ai vu 4 réponses à mes mises");
  });

  it("explique que l'IA bluffe plus, chiffres à l'appui", () => {
    const { code, message } = coach(stats(10, 8, 2));
    expect(code).toBe('bluff-plus');
    expect(message).toContain('Tu te couches 80 % du temps');
    expect(message).toContain('je mise maintenant 80 % du temps');
  });

  it("explique que l'IA ne bluffe plus contre un joueur qui suit tout", () => {
    const { code, message } = coach(stats(10, 1, 9));
    expect(code).toBe('bluff-jamais');
    expect(message).toContain('Tu suis 90 % du temps');
    expect(message).toContain("j'ai forcément le roi");
  });

  it("explique l'équilibre avec la probabilité de bluff de Nash", () => {
    const { code, message } = coach(stats(10, 5, 5));
    expect(code).toBe('equilibre');
    expect(message).toContain('Tu te couches 50 % du temps');
    expect(message).toContain('je bluffe avec le valet 17 % du temps');
  });

  it("n'ajoute pas la phrase sur les bluffs du joueur sans occasion", () => {
    expect(coach(stats(10, 8, 2)).message).not.toContain('tu bluffes');
  });

  it('ajoute la part de bluffs du joueur quand il a eu des occasions', () => {
    expect(coach(stats(10, 8, 2, 4, 1)).message).toMatch(/De ton côté, tu bluffes avec le valet 25 % du temps\.$/);
    expect(coach(stats(3, 0, 3, 2, 0)).message).toContain('tu bluffes avec le valet 0 % du temps');
  });
});
