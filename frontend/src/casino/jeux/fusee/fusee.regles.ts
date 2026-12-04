import type { Hasard } from '../../commun/hasard';
import { FUSEE_CROISSANCE, FUSEE_FACTEUR_MAISON, FUSEE_MULTIPLICATEUR_MAX } from '../../economie.config';

export type StatutFusee = 'en-vol' | 'encaisse' | 'explose';

export interface EtatFusee {
  mise: number;
  /** Multiplicateur auquel la fusée explose, tiré au décollage et caché pendant le vol. */
  explosion: number;
  statut: StatutFusee;
  multiplicateurEncaisse: number | null;
  /** Montant crédité à la fin du vol (0 si la fusée explose). */
  gain: number;
}

/** Ce que l'historique garde d'un vol (repris par le bot et le bilan). */
export interface DecisionsFusee {
  explosion: number;
  multiplicateurEncaisse: number | null;
}

const MULTIPLICATEUR_DEPART = 1;
const CENTIEMES = 100;
// Absorbe les erreurs de virgule flottante : 1.15 * 100 vaut 114.99999999999999 en JS
const TOLERANCE = 1e-9;

/** Arrondi au centième inférieur, insensible aux erreurs de virgule flottante. */
export function arrondi2Bas(x: number): number {
  return Math.floor(x * CENTIEMES + TOLERANCE) / CENTIEMES;
}

/** P(explosion ≥ m) = FACTEUR_MAISON / m : l'avantage de la maison est de 1 %, quel que soit le moment d'encaisser. */
export function tirerExplosion(hasard: Hasard): number {
  const brut = FUSEE_FACTEUR_MAISON / (1 - hasard.reel());
  return arrondi2Bas(Math.min(FUSEE_MULTIPLICATEUR_MAX, Math.max(MULTIPLICATEUR_DEPART, brut)));
}

export function multiplicateur(secondes: number): number {
  return arrondi2Bas(Math.exp(FUSEE_CROISSANCE * secondes));
}

/** Une explosion à 1.00 se produit dès le décollage : la manche est perdue sans vol. */
export function decoller(mise: number, hasard: Hasard): EtatFusee {
  const explosion = tirerExplosion(hasard);
  const statut = explosion <= MULTIPLICATEUR_DEPART ? 'explose' : 'en-vol';
  return { mise, explosion, statut, multiplicateurEncaisse: null, gain: 0 };
}

export function exploser(etat: EtatFusee): EtatFusee {
  if (etat.statut !== 'en-vol') return etat;
  return { ...etat, statut: 'explose', gain: 0 };
}

/** Encaisser au point d'explosion exact, c'est déjà trop tard : la condition est stricte. */
export function encaisser(etat: EtatFusee, m: number): EtatFusee {
  if (etat.statut !== 'en-vol') return etat;
  if (m >= etat.explosion) return exploser(etat);
  return { ...etat, statut: 'encaisse', multiplicateurEncaisse: m, gain: Math.floor(etat.mise * m + TOLERANCE) };
}
