import { formater, MESSAGES_BONNETEAU, pourcentage } from '../../coach/messages';
import { BONNETEAU_GARDES_ALERTE } from '../../economie.config';
import { estObjet } from '../../sauvegarde/stockage';
import type { MessageCoach, ResumeManche } from '../../types';
import type { ChoixFinal, DecisionsBonneteau } from './bonneteau.regles';

type CodeBonneteau = keyof typeof MESSAGES_BONNETEAU;

export interface Taux {
  parties: number;
  victoires: number;
}

function message(code: CodeBonneteau, variables: Record<string, string | number>): MessageCoach {
  return { code, message: formater(MESSAGES_BONNETEAU[code], variables) };
}

const estChoixFinal = (valeur: unknown): valeur is ChoixFinal => valeur === 'garder' || valeur === 'changer';

/** Les décisions d'une manche, ou `null` si l'historique a été modifié à la main (le coach ignore la manche). */
export function lireDecisionsBonneteau(manche: ResumeManche): DecisionsBonneteau | null {
  if (!estObjet(manche) || !estObjet(manche.decisions)) return null;
  const { decision, gagne, aDouble } = manche.decisions;
  if (!estChoixFinal(decision) || typeof gagne !== 'boolean' || typeof aDouble !== 'boolean') return null;
  return { decision, gagne, aDouble };
}

function decisionsLisibles(manches: readonly ResumeManche[]): DecisionsBonneteau[] {
  return manches.map(lireDecisionsBonneteau).filter((decisions) => decisions !== null);
}

export function tauxVictoire(manches: readonly ResumeManche[]): Record<ChoixFinal, Taux> {
  const taux: Record<ChoixFinal, Taux> = {
    garder: { parties: 0, victoires: 0 },
    changer: { parties: 0, victoires: 0 },
  };
  for (const { decision, gagne } of decisionsLisibles(manches)) {
    taux[decision].parties++;
    if (gagne) taux[decision].victoires++;
  }
  return taux;
}

/** Alerte si les BONNETEAU_GARDES_ALERTE dernières manches lisibles sont toutes des « garder ». */
export function coachGardeRepetee(manches: readonly ResumeManche[]): MessageCoach | null {
  const dernieres = decisionsLisibles(manches).slice(-BONNETEAU_GARDES_ALERTE);
  if (dernieres.length < BONNETEAU_GARDES_ALERTE || dernieres.some(({ decision }) => decision !== 'garder'))
    return null;
  return message('garde-repetee', { n: BONNETEAU_GARDES_ALERTE });
}

/** « 4 victoires sur 6 (67 %) », ou « pas encore joué ». */
function formaterTaux({ parties, victoires }: Taux): string {
  if (parties === 0) return 'pas encore joué';
  const nom = victoires > 1 ? 'victoires' : 'victoire';
  return `${victoires} ${nom} sur ${parties} (${pourcentage(victoires / parties)})`;
}

export function coachBilan(manches: readonly ResumeManche[]): MessageCoach {
  const taux = tauxVictoire(manches);
  return message('bilan', { changer: formaterTaux(taux.changer), garder: formaterTaux(taux.garder) });
}
