import { paquetComplet } from '../../commun/cartes';
import type { Hasard } from '../../commun/hasard';
import { BONNETEAU_AUTORISER_DOUBLE, BONNETEAU_GAIN } from '../../economie.config';
import type { Carte } from '../../types';

export type Gobelet = 0 | 1 | 2;
export type ChoixFinal = 'garder' | 'changer';

export interface EtatBonneteau {
  carte: Carte;
  /** Gobelet qui cache la carte. */
  position: Gobelet;
  mise: number;
  aDouble: boolean;
  /** Premier choix du joueur. */
  choix: Gobelet | null;
  /** Gobelet vide soulevé par le jeu après le premier choix. */
  souleve: Gobelet | null;
  decision: ChoixFinal | null;
  statut: 'choix' | 'decision' | 'terminee';
  gagne: boolean | null;
  gain: number;
}

/** Ce qui est gardé dans l'historique pour le coach. */
export interface DecisionsBonneteau {
  decision: ChoixFinal;
  gagne: boolean;
  aDouble: boolean;
}

const GOBELETS: readonly Gobelet[] = [0, 1, 2];
const NOMBRE_CARTES = 52;
/** Somme des numéros des 3 gobelets : le troisième vaut 3 − les deux autres. */
const SOMME_GOBELETS = 3;

/** Le gobelet qui n'est ni `a` ni `b` (deux gobelets différents). */
export function gobeletRestant(a: Gobelet, b: Gobelet): Gobelet {
  return (SOMME_GOBELETS - a - b) as Gobelet;
}

/** Tire la carte puis le gobelet qui la cache. */
export function placer(mise: number, hasard: Hasard): EtatBonneteau {
  const carte = paquetComplet()[hasard.entier(NOMBRE_CARTES)];
  const position = hasard.entier(GOBELETS.length) as Gobelet;
  return {
    carte,
    position,
    mise,
    aDouble: false,
    choix: null,
    souleve: null,
    decision: null,
    statut: 'choix',
    gagne: null,
    gain: 0,
  };
}

/**
 * Premier choix du joueur, puis révélation stricte de Monty Hall : le jeu soulève toujours un gobelet vide
 * que le joueur n'a pas choisi. Si le joueur a vu juste, il reste deux gobelets vides : on en tire un au hasard.
 */
export function choisir(etat: EtatBonneteau, gobelet: Gobelet, hasard: Hasard): EtatBonneteau {
  if (etat.statut !== 'choix') return etat;
  const vides = GOBELETS.filter((g) => g !== gobelet && g !== etat.position);
  const souleve = vides.length === 1 ? vides[0] : vides[hasard.entier(vides.length)];
  return { ...etat, choix: gobelet, souleve, statut: 'decision' };
}

export function peutDoubler(etat: EtatBonneteau): boolean {
  return BONNETEAU_AUTORISER_DOUBLE && etat.statut === 'decision' && !etat.aDouble;
}

export function doubler(etat: EtatBonneteau): EtatBonneteau {
  if (!peutDoubler(etat)) return etat;
  return { ...etat, mise: etat.mise * 2, aDouble: true };
}

/** Garder le premier choix ou changer pour le dernier gobelet fermé, puis révéler la carte. */
export function decider(etat: EtatBonneteau, decision: ChoixFinal): EtatBonneteau {
  if (etat.statut !== 'decision' || etat.choix === null || etat.souleve === null) return etat;
  const final = decision === 'garder' ? etat.choix : gobeletRestant(etat.choix, etat.souleve);
  const gagne = final === etat.position;
  return {
    ...etat,
    decision,
    statut: 'terminee',
    gagne,
    gain: gagne ? etat.mise * BONNETEAU_GAIN : 0,
  };
}
