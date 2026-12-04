import { COULEURS, comparerCartes } from '../../commun/cartes';
import { type Hasard, melanger } from '../../commun/hasard';
import type { Carte, CodeCarte, Valeur } from '../../types';

export type Acteur = 'joueur' | 'ia';
export type ActionBluff = 'passer' | 'miser' | 'suivre' | 'se-coucher';

export interface ActionJouee {
  acteur: Acteur;
  action: ActionBluff;
}

export interface EtatBluff {
  carteJoueur: Carte;
  carteIa: Carte;
  premier: Acteur;
  actions: ActionJouee[];
  /** En unités : 2 au départ (les deux antes), +1 par mise ou suivi. */
  pot: number;
  statut: 'en-cours' | 'terminee';
  gagnant: Acteur | null;
  /** Vrai si la manche s'est jouée aux cartes, faux si quelqu'un s'est couché. */
  abattage: boolean;
}

/** Ce que l'historique garde d'une manche (relu par l'adaptation de l'IA et le coach). */
export interface DecisionsBluff {
  premier: Acteur;
  actions: ActionJouee[];
  carteJoueur: CodeCarte;
  carteIa: CodeCarte;
}

/** Les trois cartes du poker de Kuhn, de la plus faible à la plus forte. */
export const VALEURS_KUHN: readonly Valeur[] = ['valet', 'dame', 'roi'];

/**
 * Les 5 séquences de Kuhn, sous forme de table : une séquence encore ouverte donne les actions possibles.
 * Toute séquence absente de la table est terminée : passer-passer, passer-miser-(se-coucher | suivre),
 * miser-(se-coucher | suivre).
 */
const SUITES: Readonly<Record<string, readonly ActionBluff[]>> = {
  '': ['passer', 'miser'],
  passer: ['passer', 'miser'],
  miser: ['se-coucher', 'suivre'],
  'passer,miser': ['se-coucher', 'suivre'],
};

const AJOUT_AU_POT: Readonly<Record<ActionBluff, number>> = { passer: 0, miser: 1, suivre: 1, 'se-coucher': 0 };

export const adversaire = (acteur: Acteur): Acteur => (acteur === 'joueur' ? 'ia' : 'joueur');

/** La séquence d'une manche, sans les acteurs : « passer,miser ». */
export const sequence = (actions: readonly ActionJouee[]): string => actions.map((a) => a.action).join(',');

export function distribuerDepuis(carteJoueur: Carte, carteIa: Carte, premier: Acteur): EtatBluff {
  return { carteJoueur, carteIa, premier, actions: [], pot: 2, statut: 'en-cours', gagnant: null, abattage: false };
}

/** Deux valeurs différentes parmi valet, dame et roi ; la couleur n'est qu'une illustration. */
export function distribuer(premier: Acteur, hasard: Hasard): EtatBluff {
  const [valeurJoueur, valeurIa] = melanger(VALEURS_KUHN, hasard);
  const tirer = (valeur: Valeur): Carte => {
    const couleur = COULEURS[hasard.entier(COULEURS.length)];
    return { valeur, couleur, code: `${valeur}-${couleur}` };
  };
  return distribuerDepuis(tirer(valeurJoueur), tirer(valeurIa), premier);
}

export function aQuiDeParler(etat: EtatBluff): Acteur | null {
  if (etat.statut === 'terminee') return null;
  return etat.actions.length % 2 === 0 ? etat.premier : adversaire(etat.premier);
}

export function actionsPossibles(etat: EtatBluff): ActionBluff[] {
  if (etat.statut === 'terminee') return [];
  return [...SUITES[sequence(etat.actions)]];
}

function conclure(etat: EtatBluff): EtatBluff {
  const [dernier] = etat.actions.slice(-1);
  // Se coucher abandonne le pot à l'autre, qui vient forcément de miser
  if (dernier.action === 'se-coucher') {
    return { ...etat, statut: 'terminee', gagnant: adversaire(dernier.acteur), abattage: false };
  }
  const gagnant = comparerCartes(etat.carteJoueur, etat.carteIa) > 0 ? 'joueur' : 'ia';
  return { ...etat, statut: 'terminee', gagnant, abattage: true };
}

/** Une action refusée (pas son tour, action impossible, manche finie) renvoie l'état inchangé. */
export function jouer(etat: EtatBluff, acteur: Acteur, action: ActionBluff): EtatBluff {
  if (aQuiDeParler(etat) !== acteur || !actionsPossibles(etat).includes(action)) return etat;
  const suivant: EtatBluff = {
    ...etat,
    actions: [...etat.actions, { acteur, action }],
    pot: etat.pot + AJOUT_AU_POT[action],
  };
  return Object.hasOwn(SUITES, sequence(suivant.actions)) ? suivant : conclure(suivant);
}

/** Unités versées par le joueur : son ante, plus ses mises et ses suivis. */
export function versementsJoueur(etat: EtatBluff): number {
  return 1 + etat.actions.filter((a) => a.acteur === 'joueur').reduce((total, a) => total + AJOUT_AU_POT[a.action], 0);
}

export function decisionsDe(etat: EtatBluff): DecisionsBluff {
  return { premier: etat.premier, actions: etat.actions, carteJoueur: etat.carteJoueur.code, carteIa: etat.carteIa.code };
}
