import { formater, MESSAGES_BLUFF, pourcentage } from '../../coach/messages';
import { BLUFF_ECHANTILLON_MIN } from '../../economie.config';
import type { MessageCoach } from '../../types';
import type { Adaptation, StatistiquesBluff } from './bluff.adaptation';

/** Part d'un total, en pourcentage ; un total nul n'arrive pas ici (les appelants le vérifient). */
const part = (n: number, total: number) => pourcentage(n / total);

function constat(stats: StatistiquesBluff, { style, strategie }: Adaptation): { code: string; message: string } {
  if (stats.observations < BLUFF_ECHANTILLON_MIN) {
    const message = formater(MESSAGES_BLUFF.observation, {
      observations: stats.observations,
      reste: BLUFF_ECHANTILLON_MIN - stats.observations,
    });
    return { code: 'observation', message };
  }
  const variables = {
    couche: part(stats.couches, stats.observations),
    suivi: part(stats.suivis, stats.observations),
    bluff: pourcentage(strategie.bluffPremier),
  };
  return { code: style, message: formater(MESSAGES_BLUFF[style], variables) };
}

/** Ce que l'IA a observé et ce qu'elle a changé ; jamais `null` : le composant décide quand l'appeler. */
export function coachBluff(stats: StatistiquesBluff, adaptation: Adaptation): MessageCoach {
  const { code, message } = constat(stats, adaptation);
  // Sans occasion de bluffer, pas de « 0 % de bluffs » trompeur (ni de division par zéro)
  if (stats.occasionsBluff === 0) return { code, message };
  const tesBluffs = formater(MESSAGES_BLUFF['tes-bluffs'], { bluffs: part(stats.bluffs, stats.occasionsBluff) });
  return { code, message: `${message} ${tesBluffs}` };
}
