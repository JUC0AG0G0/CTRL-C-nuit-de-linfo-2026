import { FUSEE_CIBLE_BOT, FUSEE_VOLS_BILAN } from '../../economie.config';
import { estObjet } from '../../sauvegarde/stockage';
import type { ResumeManche } from '../../types';
import { type DecisionsFusee, encaisser } from './fusee.regles';

/** Soldes cumulés (gain − mise) du joueur et du bot après chaque vol. */
export interface PointBilan {
  vol: number;
  joueur: number;
  bot: number;
}

const estNombre = (valeur: unknown): valeur is number => typeof valeur === 'number' && Number.isFinite(valeur);

// L'historique vient du localStorage : une manche modifiée à la main ne doit pas faire planter le coach
function estMancheFusee(manche: unknown): manche is ResumeManche<DecisionsFusee> {
  if (!estObjet(manche) || !estNombre(manche.mise) || !estNombre(manche.gain) || !estObjet(manche.decisions)) return false;
  const { explosion, multiplicateurEncaisse } = manche.decisions;
  return estNombre(explosion) && (multiplicateurEncaisse === null || estNombre(multiplicateurEncaisse));
}

/** Garde de type : seules les manches lisibles de la Fusée. */
export function manchesFusee(manches: readonly unknown[]): ResumeManche<DecisionsFusee>[] {
  return manches.filter(estMancheFusee);
}

/** Ce qu'aurait gagné le bot sur ce vol : mêmes règles que le joueur, encaissement à ×1.5. */
export function gainBot(mise: number, explosion: number): number {
  return encaisser({ mise, explosion, statut: 'en-vol', multiplicateurEncaisse: null, gain: 0 }, FUSEE_CIBLE_BOT).gain;
}

/** Vrai tous les FUSEE_VOLS_BILAN vols de la visite : c'est là que le bilan s'affiche. */
export function estVolDeBilan(nbVols: number): boolean {
  return nbVols > 0 && nbVols % FUSEE_VOLS_BILAN === 0;
}

export function courbesBilan(manches: readonly ResumeManche[]): PointBilan[] {
  let joueur = 0;
  let bot = 0;
  return manchesFusee(manches).map(({ mise, gain, decisions }, i) => {
    joueur += gain - mise;
    bot += gainBot(mise, decisions.explosion) - mise;
    return { vol: i + 1, joueur, bot };
  });
}
