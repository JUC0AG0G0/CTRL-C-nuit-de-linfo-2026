import { paquetComplet } from '../../commun/cartes';
import { type Hasard, melanger } from '../../commun/hasard';
import { BLACKJACK_MULTIPLICATEUR_NATUREL, BLACKJACK_MULTIPLICATEUR_VICTOIRE } from '../../economie.config';
import type { Carte, CodeCarte, Valeur } from '../../types';

export type ResultatBlackjack = 'victoire' | 'blackjack' | 'egalite' | 'defaite';
export type ActionBlackjack = 'tirer' | 'rester' | 'doubler';

/** Main du joueur AVANT l'action, et carte visible du croupier : de quoi rejouer la décision (coach). */
export interface DecisionBlackjack {
  action: ActionBlackjack;
  main: CodeCarte[];
  carteCroupier: CodeCarte;
}

export interface EtatBlackjack {
  paquet: Carte[];
  joueur: Carte[];
  /** `croupier[1]` est la carte cachée tant que le statut est `tour-joueur`. */
  croupier: Carte[];
  /** Mise engagée : déjà doublée si `aDouble`. */
  mise: number;
  aDouble: boolean;
  statut: 'tour-joueur' | 'terminee';
  resultat: ResultatBlackjack | null;
  /** Montant crédité en fin de manche (mise comprise). */
  gain: number;
  decisions: DecisionBlackjack[];
}

const BLACKJACK = 21;
const SEUIL_CROUPIER = 17;
const BONUS_AS = 10;

/** Valeur d'une carte quand l'as compte 1 : figures 10, autres cartes leur valeur nominale. */
export function valeurDure(valeur: Valeur): number {
  if (valeur === 'as') return 1;
  if (valeur === 'valet' || valeur === 'dame' || valeur === 'roi') return 10;
  return Number(valeur);
}

/** Total le plus haut sans dépasser 21 ; `soft` = un as y est compté 11. */
export function valeurMain(cartes: readonly Carte[]): { total: number; soft: boolean } {
  const dur = cartes.reduce((somme, carte) => somme + valeurDure(carte.valeur), 0);
  const soft = cartes.some((c) => c.valeur === 'as') && dur + BONUS_AS <= BLACKJACK;
  return { total: soft ? dur + BONUS_AS : dur, soft };
}

function estNaturel(cartes: readonly Carte[]): boolean {
  return cartes.length === 2 && valeurMain(cartes).total === BLACKJACK;
}

function gainPour(resultat: ResultatBlackjack, mise: number): number {
  if (resultat === 'blackjack') return Math.floor(mise * BLACKJACK_MULTIPLICATEUR_NATUREL);
  if (resultat === 'victoire') return mise * BLACKJACK_MULTIPLICATEUR_VICTOIRE;
  return resultat === 'egalite' ? mise : 0;
}

function terminer(etat: EtatBlackjack, resultat: ResultatBlackjack): EtatBlackjack {
  return { ...etat, statut: 'terminee', resultat, gain: gainPour(resultat, etat.mise) };
}

function resultatNaturel(joueur: boolean, croupier: boolean): ResultatBlackjack | null {
  if (joueur && croupier) return 'egalite';
  if (joueur) return 'blackjack';
  return croupier ? 'defaite' : null;
}

export function nouvelleMainDepuisPaquet(mise: number, paquet: readonly Carte[]): EtatBlackjack {
  const [j1, c1, j2, c2, ...reste] = paquet;
  const etat: EtatBlackjack = {
    paquet: reste,
    joueur: [j1, j2],
    croupier: [c1, c2],
    mise,
    aDouble: false,
    statut: 'tour-joueur',
    resultat: null,
    gain: 0,
    decisions: [],
  };
  const naturel = resultatNaturel(estNaturel(etat.joueur), estNaturel(etat.croupier));
  return naturel ? terminer(etat, naturel) : etat;
}

export function nouvelleMain(mise: number, hasard: Hasard): EtatBlackjack {
  return nouvelleMainDepuisPaquet(mise, melanger(paquetComplet(), hasard));
}

function noterDecision(etat: EtatBlackjack, action: ActionBlackjack): EtatBlackjack {
  const decision: DecisionBlackjack = {
    action,
    main: etat.joueur.map((c) => c.code),
    carteCroupier: etat.croupier[0].code,
  };
  return { ...etat, decisions: [...etat.decisions, decision] };
}

function donnerAuJoueur(etat: EtatBlackjack): EtatBlackjack {
  const [carte, ...reste] = etat.paquet;
  return { ...etat, joueur: [...etat.joueur, carte], paquet: reste };
}

/** Le croupier tire sous 17 et reste à partir de 17 (soft compris), puis la manche se résout. */
function jouerCroupier(etat: EtatBlackjack): EtatBlackjack {
  const croupier = [...etat.croupier];
  const paquet = [...etat.paquet];
  while (valeurMain(croupier).total < SEUIL_CROUPIER) croupier.push(paquet.shift() as Carte);
  const suivant = { ...etat, croupier, paquet };
  const totalJoueur = valeurMain(etat.joueur).total;
  const totalCroupier = valeurMain(croupier).total;
  if (totalCroupier > BLACKJACK || totalJoueur > totalCroupier) return terminer(suivant, 'victoire');
  return terminer(suivant, totalJoueur === totalCroupier ? 'egalite' : 'defaite');
}

/** Après une carte : défaite au-delà de 21, tour du croupier à 21, sinon le joueur continue. */
function apresCarte(etat: EtatBlackjack): EtatBlackjack {
  const { total } = valeurMain(etat.joueur);
  if (total > BLACKJACK) return terminer(etat, 'defaite');
  return total === BLACKJACK ? jouerCroupier(etat) : etat;
}

export function tirer(etat: EtatBlackjack): EtatBlackjack {
  if (etat.statut !== 'tour-joueur') return etat;
  return apresCarte(donnerAuJoueur(noterDecision(etat, 'tirer')));
}

export function rester(etat: EtatBlackjack): EtatBlackjack {
  if (etat.statut !== 'tour-joueur') return etat;
  return jouerCroupier(noterDecision(etat, 'rester'));
}

export function peutDoubler(etat: EtatBlackjack): boolean {
  return etat.statut === 'tour-joueur' && etat.joueur.length === 2;
}

export function doubler(etat: EtatBlackjack): EtatBlackjack {
  if (!peutDoubler(etat)) throw new Error('Doubler n’est possible que sur les 2 premières cartes.');
  const double = donnerAuJoueur({ ...noterDecision(etat, 'doubler'), mise: etat.mise * 2, aDouble: true });
  const { total } = valeurMain(double.joueur);
  return total > BLACKJACK ? terminer(double, 'defaite') : jouerCroupier(double);
}
