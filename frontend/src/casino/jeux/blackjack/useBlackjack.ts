import { useState } from 'react';
import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { useCasino } from '../../sauvegarde/CasinoContext';
import type { MessageCoach } from '../../types';
import { coachBlackjack } from './blackjack.coach';
import * as regles from './blackjack.regles';
import type { ActionBlackjack, EtatBlackjack } from './blackjack.regles';
import { risqueDepasser } from './blackjack.risque';

export interface ControleBlackjack {
  /** `null` : phase « mise », aucune manche en cours. */
  etat: EtatBlackjack | null;
  /** La règle l'autorise ET le solde couvre une seconde mise. */
  peutDoubler: boolean;
  /** Risque de dépasser 21 en tirant, pendant le tour du joueur ; `null` sinon. */
  risque: number | null;
  /** Commentaire du coach sur la dernière décision. */
  coach: MessageCoach | null;
  distribuer(mise: number): void;
  tirer(): void;
  rester(): void;
  doubler(): void;
  /** Retour à la phase « mise ». */
  nouvelleMain(): void;
}

/**
 * Contrôleur du blackjack : tout sauf l'affichage (état de la manche, hasard, débits, crédits, coach).
 * Chaque action relit la manche avec `lire()` : deux clics avant le re-rendu ne jouent qu'une fois.
 * La future table 3D réutilisera ce hook tel quel.
 */
export function useBlackjack(): ControleBlackjack {
  const { solde, debiter, crediter } = useCasino();
  const { etat, lire, ecrire } = useEtatJeu<EtatBlackjack | null>(null);
  const [coach, setCoach] = useState<MessageCoach | null>(null);

  // Seul endroit qui crédite : appelé une fois, au passage de la manche à « terminee »
  function appliquer(suivant: EtatBlackjack) {
    ecrire(suivant);
    if (suivant.statut === 'terminee') {
      crediter(suivant.gain, 'blackjack', { mise: suivant.mise, gain: suivant.gain, decisions: suivant.decisions });
    }
  }

  // Le coach juge la décision avec ce que le joueur voyait AVANT l'action : sa main et le risque affiché
  function conseiller(action: ActionBlackjack, courant: EtatBlackjack) {
    setCoach(
      coachBlackjack({ action, main: courant.joueur, carteCroupier: courant.croupier[0], risque: risqueDepasser(courant) }),
    );
  }

  function jouer(action: 'tirer' | 'rester', regle: (courant: EtatBlackjack) => EtatBlackjack) {
    const courant = lire();
    if (courant?.statut !== 'tour-joueur') return;
    conseiller(action, courant);
    appliquer(regle(courant));
  }

  return {
    etat,
    peutDoubler: etat !== null && regles.peutDoubler(etat) && solde >= etat.mise,
    risque: etat?.statut === 'tour-joueur' ? risqueDepasser(etat) : null,
    coach,
    distribuer(mise) {
      if (lire() !== null || !debiter(mise)) return;
      setCoach(null);
      appliquer(regles.nouvelleMain(mise, hasardCrypto));
    },
    tirer: () => jouer('tirer', regles.tirer),
    rester: () => jouer('rester', regles.rester),
    doubler() {
      const courant = lire();
      if (!courant || !regles.peutDoubler(courant) || !debiter(courant.mise)) return;
      conseiller('doubler', courant);
      appliquer(regles.doubler(courant));
    },
    nouvelleMain: () => ecrire(null),
  };
}
