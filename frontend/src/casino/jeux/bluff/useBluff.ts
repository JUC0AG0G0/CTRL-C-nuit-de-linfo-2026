import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { BLUFF_UNITE } from '../../economie.config';
import { useCasino } from '../../sauvegarde/CasinoContext';
import { decisionIa, STRATEGIE_NASH } from './bluff.ia';
import * as regles from './bluff.regles';
import type { ActionBluff, EtatBluff } from './bluff.regles';

/**
 * De quoi payer l'ante, puis une mise ou un suivi : au poker de Kuhn, chacun verse au plus une unité
 * après l'ante. Ce seuil garantit donc que le joueur peut toujours payer pendant la manche.
 */
export const SOLDE_MIN_BLUFF = 2 * BLUFF_UNITE;

const ACTIONS_PAYANTES: readonly ActionBluff[] = ['miser', 'suivre'];

export interface ControleBluff {
  /** `null` : aucune manche jouée pendant la visite. Une manche terminée reste affichée jusqu'à la suivante. */
  etat: EtatBluff | null;
  /** Actions proposées au joueur ; vide si ce n'est pas à lui de parler. */
  actions: ActionBluff[];
  /** Pas de manche en cours, et le solde couvre `SOLDE_MIN_BLUFF`. */
  peutCommencer: boolean;
  nouvelleManche(): void;
  agir(action: ActionBluff): void;
}

/**
 * Contrôleur du Bluff : état de la manche, hasard, débits, crédits. L'IA répond dans le même gestionnaire
 * que le joueur : quand l'écran se redessine, c'est de nouveau au joueur de parler, ou la manche est finie.
 * Chaque action relit la manche avec `lire()` : deux clics avant le re-rendu ne jouent qu'une fois.
 */
export function useBluff(): ControleBluff {
  const { solde, debiter, crediter } = useCasino();
  const { etat, lire, ecrire } = useEtatJeu<EtatBluff | null>(null);
  // Seul endroit où l'IA choisit sa stratégie
  const strategie = STRATEGIE_NASH;

  function repondreIa(courant: EtatBluff): EtatBluff {
    if (regles.aQuiDeParler(courant) !== 'ia') return courant;
    return regles.jouer(courant, 'ia', decisionIa(courant, strategie, hasardCrypto));
  }

  // Seul endroit qui crédite : appelé une fois, au passage de la manche à « terminee »
  function appliquer(suivant: EtatBluff) {
    ecrire(suivant);
    if (suivant.statut !== 'terminee') return;
    const gain = suivant.gagnant === 'joueur' ? suivant.pot * BLUFF_UNITE : 0;
    crediter(gain, 'bluff', {
      mise: regles.versementsJoueur(suivant) * BLUFF_UNITE,
      gain,
      decisions: regles.decisionsDe(suivant),
    });
  }

  const enCours = etat?.statut === 'en-cours';
  return {
    etat,
    actions: etat && regles.aQuiDeParler(etat) === 'joueur' ? regles.actionsPossibles(etat) : [],
    peutCommencer: !enCours && solde >= SOLDE_MIN_BLUFF,
    nouvelleManche() {
      const courant = lire();
      if (courant?.statut === 'en-cours' || solde < SOLDE_MIN_BLUFF || !debiter(BLUFF_UNITE)) return;
      // Le premier à parler alterne d'une manche à l'autre ; le joueur ouvre la visite
      const premier = courant ? regles.adversaire(courant.premier) : 'joueur';
      appliquer(repondreIa(regles.distribuer(premier, hasardCrypto)));
    },
    agir(action) {
      const courant = lire();
      if (!courant || regles.aQuiDeParler(courant) !== 'joueur' || !regles.actionsPossibles(courant).includes(action)) {
        return;
      }
      if (ACTIONS_PAYANTES.includes(action) && !debiter(BLUFF_UNITE)) return;
      appliquer(repondreIa(regles.jouer(courant, 'joueur', action)));
    },
  };
}
