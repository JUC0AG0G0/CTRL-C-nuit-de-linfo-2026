import { formater, MESSAGES_FUSEE, pourcentage } from '../../coach/messages';
import { FUSEE_CIBLE_BOT, FUSEE_FACTEUR_MAISON, FUSEE_FENETRE_REFAIRE, FUSEE_VOLS_BILAN } from '../../economie.config';
import type { MessageCoach, ResumeManche } from '../../types';
import { courbesBilan, manchesFusee } from './fusee.bilan';

type CodeFusee = keyof typeof MESSAGES_FUSEE;

function message(code: CodeFusee, variables: Record<string, string | number>): MessageCoach {
  return { code, message: formater(MESSAGES_FUSEE[code], variables) };
}

const moyenne = (valeurs: readonly number[]) => valeurs.reduce((somme, v) => somme + v, 0) / valeurs.length;
const avecSigne = (n: number) => (n > 0 ? `+${n}` : String(n));

/**
 * Sur les derniers vols, compare les objectifs encaissés juste après une perte à ceux encaissés juste après un gain.
 * Un vol explosé compte comme une perte, mais pas comme un objectif (on ne sait pas où le joueur visait).
 */
export function coachRefaire(manches: readonly ResumeManche[]): MessageCoach | null {
  // un vol de plus que la fenêtre : le premier vol de la fenêtre a besoin du résultat du vol d'avant
  const vols = manchesFusee(manches).slice(-(FUSEE_FENETRE_REFAIRE + 1));
  const apresPerte: number[] = [];
  const apresGain: number[] = [];
  for (let i = 1; i < vols.length; i++) {
    const objectif = vols[i].decisions.multiplicateurEncaisse;
    if (objectif === null) continue;
    (vols[i - 1].gain < vols[i - 1].mise ? apresPerte : apresGain).push(objectif);
  }
  if (apresPerte.length === 0 || apresGain.length === 0) return null;
  const [perte, gain] = [moyenne(apresPerte), moyenne(apresGain)];
  if (perte <= gain) return null;
  return message('refaire', { apresPerte: perte.toFixed(2), apresGain: gain.toFixed(2) });
}

/** Tous les FUSEE_VOLS_BILAN vols de la visite : l'espérance, et le bilan du joueur face au bot. */
export function coachEsperance(nbVols: number, manches: readonly ResumeManche[]): MessageCoach | null {
  if (nbVols === 0 || nbVols % FUSEE_VOLS_BILAN !== 0) return null;
  const [dernier] = courbesBilan(manches.slice(-FUSEE_VOLS_BILAN)).slice(-1);
  if (!dernier) return null;
  return message('esperance', {
    chance: pourcentage(FUSEE_FACTEUR_MAISON / FUSEE_CIBLE_BOT),
    cible: FUSEE_CIBLE_BOT,
    n: FUSEE_VOLS_BILAN,
    joueur: avecSigne(dernier.joueur),
    bot: avecSigne(dernier.bot),
  });
}
