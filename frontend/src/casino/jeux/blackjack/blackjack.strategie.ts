import type { Carte } from '../../types';
import { valeurMain } from './blackjack.regles';

export type Conseil = 'tirer' | 'rester' | 'doubler';

/**
 * Stratégie de base : 1 paquet, le croupier reste sur soft 17, sans split.
 * Une ligne par total du joueur ; une lettre par carte visible du croupier : 2, 3, … 10, puis as.
 * T = tirer, R = rester, D = doubler avec 2 cartes (sinon tirer), S = doubler avec 2 cartes (sinon rester).
 * Une ligne vaut pour son total et les suivants, jusqu'à la ligne d'après (13 couvre 13 à 16).
 */
const MAINS_DURES: Record<number, string> = {
  7: 'TTTTTTTTTT', // 7 et moins
  8: 'TTTDDTTTTT',
  9: 'DDDDDTTTTT',
  10: 'DDDDDDDDTT',
  11: 'DDDDDDDDDD',
  12: 'TTRRRTTTTT',
  13: 'RRRRRTTTTT',
  17: 'RRRRRRRRRR',
};

const MAINS_SOFT: Record<number, string> = {
  12: 'TTTTTTTTTT', // as + as
  13: 'TTDDDTTTTT',
  17: 'DDDDDTTTTT',
  18: 'RSSSSRRTTR',
  19: 'RRRRSRRRRR',
  20: 'RRRRRRRRRR',
};

/** Ligne du plus grand total de la table qui ne dépasse pas `total` (la plus basse si `total` est en dessous). */
function ligne(table: Record<number, string>, total: number): string {
  const totaux = Object.keys(table).map(Number);
  const cle = Math.max(Math.min(...totaux), ...totaux.filter((t) => t <= total));
  return table[cle];
}

export function strategieDeBase(main: readonly Carte[], carteCroupier: Carte): Conseil {
  const { total, soft } = valeurMain(main);
  // as seul = 11 : la colonne va de 0 (un 2) à 9 (un as)
  const colonne = valeurMain([carteCroupier]).total - 2;
  const lettre = ligne(soft ? MAINS_SOFT : MAINS_DURES, total)[colonne];
  const deuxCartes = main.length === 2;
  if (lettre === 'T') return 'tirer';
  if (lettre === 'D') return deuxCartes ? 'doubler' : 'tirer';
  if (lettre === 'S') return deuxCartes ? 'doubler' : 'rester';
  return 'rester';
}
