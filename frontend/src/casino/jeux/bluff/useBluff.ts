import { useRef, useState } from 'react';
import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { BLUFF_COACH_FREQUENCE, BLUFF_UNITE, HISTORIQUE_MAX } from '../../economie.config';
import { useCasino } from '../../sauvegarde/CasinoContext';
import type { MessageCoach, ResumeManche } from '../../types';
import { type Adaptation, adapter, type StyleIa, statistiquesJoueur } from './bluff.adaptation';
import { coachBluff } from './bluff.coach';
import { decisionIa } from './bluff.ia';
import * as regles from './bluff.regles';
import type { ActionBluff, EtatBluff } from './bluff.regles';

/**
 * De quoi payer l'ante, puis une mise ou un suivi : au poker de Kuhn, chacun verse au plus une unité
 * après l'ante. Ce seuil garantit donc que le joueur peut toujours payer pendant la manche.
 */
export const SOLDE_MIN_BLUFF = 2 * BLUFF_UNITE;

const ACTIONS_PAYANTES: readonly ActionBluff[] = ['miser', 'suivre'];

/** Une manche et la stratégie de l'IA, choisie au début de la manche et gardée jusqu'à la fin. */
interface Manche {
  etat: EtatBluff;
  adaptation: Adaptation;
}

export interface ControleBluff {
  /** `null` : aucune manche jouée pendant la visite. Une manche terminée reste affichée jusqu'à la suivante. */
  etat: EtatBluff | null;
  /** Actions proposées au joueur ; vide si ce n'est pas à lui de parler. */
  actions: ActionBluff[];
  /** Style de l'IA pendant la manche en cours ; entre deux manches, celui de la prochaine. */
  style: StyleIa;
  /** Ce que l'IA a observé et ce qu'elle a changé, toutes les `BLUFF_COACH_FREQUENCE` manches de la visite. */
  coach: MessageCoach | null;
  /** Pas de manche en cours, et le solde couvre `SOLDE_MIN_BLUFF`. */
  peutCommencer: boolean;
  nouvelleManche(): void;
  agir(action: ActionBluff): void;
}

/**
 * Contrôleur du Bluff : état de la manche, hasard, débits, crédits, adaptation de l'IA et coach.
 * L'IA répond dans le même gestionnaire que le joueur : quand l'écran se redessine, c'est de nouveau
 * au joueur de parler, ou la manche est finie.
 * Chaque action relit la manche avec `lire()` : deux clics avant le re-rendu ne jouent qu'une fois.
 */
export function useBluff(): ControleBluff {
  const { solde, historique, debiter, crediter } = useCasino();
  const { etat: manche, lire, ecrire } = useEtatJeu<Manche | null>(null);
  const [coach, setCoach] = useState<MessageCoach | null>(null);
  // Compte les manches de la visite : la longueur de l'historique plafonne à HISTORIQUE_MAX
  const manchesVisite = useRef(0);
  const historiqueBluff = historique.bluff ?? [];
  // Seul endroit où l'IA choisit sa stratégie : d'après les habitudes du joueur, lues dans l'historique
  const prochaineAdaptation = adapter(statistiquesJoueur(historiqueBluff));

  function repondreIa(courante: Manche): Manche {
    const { etat, adaptation } = courante;
    if (regles.aQuiDeParler(etat) !== 'ia') return courante;
    return { adaptation, etat: regles.jouer(etat, 'ia', decisionIa(etat, adaptation.strategie, hasardCrypto)) };
  }

  function conseiller(resume: ResumeManche) {
    manchesVisite.current += 1;
    if (manchesVisite.current % BLUFF_COACH_FREQUENCE !== 0) return;
    // L'historique de ce rendu ne contient pas encore la manche qui vient d'être créditée
    const stats = statistiquesJoueur([...historiqueBluff, resume].slice(-HISTORIQUE_MAX));
    setCoach(coachBluff(stats, adapter(stats)));
  }

  // Seul endroit qui crédite : appelé une fois, au passage de la manche à « terminee »
  function appliquer(suivante: Manche) {
    ecrire(suivante);
    const { etat } = suivante;
    if (etat.statut !== 'terminee') return;
    const gain = etat.gagnant === 'joueur' ? etat.pot * BLUFF_UNITE : 0;
    const resume = { mise: regles.versementsJoueur(etat) * BLUFF_UNITE, gain, decisions: regles.decisionsDe(etat) };
    crediter(gain, 'bluff', resume);
    conseiller({ ...resume, termineeLe: new Date().toISOString() });
  }

  const etat = manche?.etat ?? null;
  const enCours = manche?.etat.statut === 'en-cours';
  return {
    etat,
    actions: etat && regles.aQuiDeParler(etat) === 'joueur' ? regles.actionsPossibles(etat) : [],
    style: manche?.etat.statut === 'en-cours' ? manche.adaptation.style : prochaineAdaptation.style,
    coach,
    peutCommencer: !enCours && solde >= SOLDE_MIN_BLUFF,
    nouvelleManche() {
      const courante = lire();
      if (courante?.etat.statut === 'en-cours' || solde < SOLDE_MIN_BLUFF || !debiter(BLUFF_UNITE)) return;
      setCoach(null);
      // Le premier à parler alterne d'une manche à l'autre ; le joueur ouvre la visite
      const premier = courante ? regles.adversaire(courante.etat.premier) : 'joueur';
      appliquer(repondreIa({ etat: regles.distribuer(premier, hasardCrypto), adaptation: prochaineAdaptation }));
    },
    agir(action) {
      const courante = lire();
      if (!courante || regles.aQuiDeParler(courante.etat) !== 'joueur') return;
      if (!regles.actionsPossibles(courante.etat).includes(action)) return;
      if (ACTIONS_PAYANTES.includes(action) && !debiter(BLUFF_UNITE)) return;
      appliquer(repondreIa({ ...courante, etat: regles.jouer(courante.etat, 'joueur', action) }));
    },
  };
}
