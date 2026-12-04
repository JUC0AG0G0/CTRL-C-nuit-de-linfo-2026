import { COULEURS } from '../../commun/cartes';
import {
  BLUFF_BLUFF_MAX,
  BLUFF_ECHANTILLON_MIN,
  BLUFF_SEUIL_COUCHE,
  BLUFF_SEUIL_SUIVI,
} from '../../economie.config';
import { estObjet } from '../../sauvegarde/stockage';
import type { CodeCarte, ResumeManche } from '../../types';
import { STRATEGIE_NASH, type StrategieIa } from './bluff.ia';
import { type ActionBluff, type ActionJouee, type DecisionsBluff, VALEURS_KUHN } from './bluff.regles';

export interface StatistiquesBluff {
  /** Manches où le joueur a répondu à une mise de l'IA (en se couchant ou en suivant). */
  observations: number;
  couches: number;
  suivis: number;
  /** Manches où le joueur avait le valet et pouvait miser (il ouvrait, ou l'IA a passé). */
  occasionsBluff: number;
  /** Occasions où il a misé avec le valet. */
  bluffs: number;
}

export type StyleIa = 'equilibre' | 'bluff-plus' | 'bluff-jamais';

export interface Adaptation {
  style: StyleIa;
  strategie: StrategieIa;
}

const ACTEURS: readonly unknown[] = ['joueur', 'ia'];
const ACTIONS: readonly unknown[] = ['passer', 'miser', 'suivre', 'se-coucher'] satisfies ActionBluff[];

const estCarteKuhn = (code: unknown): code is CodeCarte => {
  if (typeof code !== 'string') return false;
  const [valeur, couleur] = code.split('-');
  return (VALEURS_KUHN as readonly string[]).includes(valeur) && (COULEURS as readonly string[]).includes(couleur);
};

const estActionJouee = (action: unknown): action is ActionJouee =>
  estObjet(action) && ACTEURS.includes(action.acteur) && ACTIONS.includes(action.action);

// L'historique vient du localStorage : une manche modifiée à la main ne doit pas faire planter l'IA ni le coach
export function lireDecisionsBluff(manche: ResumeManche): DecisionsBluff | null {
  if (!estObjet(manche) || !estObjet(manche.decisions)) return null;
  const { premier, actions, carteJoueur, carteIa } = manche.decisions;
  const lisible =
    ACTEURS.includes(premier) &&
    Array.isArray(actions) &&
    actions.every(estActionJouee) &&
    estCarteKuhn(carteJoueur) &&
    estCarteKuhn(carteIa);
  return lisible ? (manche.decisions as unknown as DecisionsBluff) : null;
}

const STATISTIQUES_VIDES: StatistiquesBluff = { observations: 0, couches: 0, suivis: 0, occasionsBluff: 0, bluffs: 0 };

function ajouter(stats: StatistiquesBluff, { actions, carteJoueur }: DecisionsBluff): StatistiquesBluff {
  const duJoueur = actions.filter((a) => a.acteur === 'joueur').map((a) => a.action);
  // Au poker de Kuhn, le joueur ne se couche ou ne suit qu'en réponse à une mise de l'IA
  const couche = duJoueur.includes('se-coucher');
  const suivi = duJoueur.includes('suivre');
  // Passer ou miser n'est possible que quand la mise était permise
  const avecValet = carteJoueur.startsWith('valet-');
  const occasion = avecValet && duJoueur.some((a) => a === 'passer' || a === 'miser');
  return {
    observations: stats.observations + Number(couche || suivi),
    couches: stats.couches + Number(couche),
    suivis: stats.suivis + Number(suivi),
    occasionsBluff: stats.occasionsBluff + Number(occasion),
    bluffs: stats.bluffs + Number(avecValet && duJoueur.includes('miser')),
  };
}

/** Les habitudes du joueur, lues dans l'historique sauvegardé (les manches illisibles sont ignorées). */
export function statistiquesJoueur(manches: readonly ResumeManche[]): StatistiquesBluff {
  return manches.reduce((stats, manche) => {
    const decisions = lireDecisionsBluff(manche);
    return decisions ? ajouter(stats, decisions) : stats;
  }, STATISTIQUES_VIDES);
}

/** Contre un joueur qui se couche trop, l'IA bluffe plus ; contre un joueur qui suit tout, elle ne bluffe plus. */
export function adapter(stats: StatistiquesBluff): Adaptation {
  if (stats.observations < BLUFF_ECHANTILLON_MIN) return { style: 'equilibre', strategie: STRATEGIE_NASH };
  if (stats.couches / stats.observations > BLUFF_SEUIL_COUCHE) {
    return { style: 'bluff-plus', strategie: { bluffPremier: BLUFF_BLUFF_MAX, bluffSecond: BLUFF_BLUFF_MAX } };
  }
  if (stats.suivis / stats.observations > BLUFF_SEUIL_SUIVI) {
    return { style: 'bluff-jamais', strategie: { bluffPremier: 0, bluffSecond: 0 } };
  }
  return { style: 'equilibre', strategie: STRATEGIE_NASH };
}
