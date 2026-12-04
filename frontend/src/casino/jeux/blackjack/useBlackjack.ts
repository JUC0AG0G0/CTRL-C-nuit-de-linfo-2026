import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { useCasino } from '../../sauvegarde/CasinoContext';
import * as regles from './blackjack.regles';
import type { EtatBlackjack } from './blackjack.regles';

export interface ControleBlackjack {
  /** `null` : phase « mise », aucune manche en cours. */
  etat: EtatBlackjack | null;
  /** La règle l'autorise ET le solde couvre une seconde mise. */
  peutDoubler: boolean;
  distribuer(mise: number): void;
  tirer(): void;
  rester(): void;
  doubler(): void;
  /** Retour à la phase « mise ». */
  nouvelleMain(): void;
}

/**
 * Contrôleur du blackjack : tout sauf l'affichage (état de la manche, hasard, débits, crédits).
 * Chaque action relit la manche avec `lire()` : deux clics avant le re-rendu ne jouent qu'une fois.
 * La future table 3D réutilisera ce hook tel quel.
 */
export function useBlackjack(): ControleBlackjack {
  const { solde, debiter, crediter } = useCasino();
  const { etat, lire, ecrire } = useEtatJeu<EtatBlackjack | null>(null);

  // Seul endroit qui crédite : appelé une fois, au passage de la manche à « terminee »
  function appliquer(suivant: EtatBlackjack) {
    ecrire(suivant);
    if (suivant.statut === 'terminee') {
      crediter(suivant.gain, 'blackjack', { mise: suivant.mise, gain: suivant.gain, decisions: suivant.decisions });
    }
  }

  function jouer(regle: (courant: EtatBlackjack) => EtatBlackjack) {
    const courant = lire();
    if (courant?.statut === 'tour-joueur') appliquer(regle(courant));
  }

  return {
    etat,
    peutDoubler: etat !== null && regles.peutDoubler(etat) && solde >= etat.mise,
    distribuer(mise) {
      if (lire() !== null || !debiter(mise)) return;
      appliquer(regles.nouvelleMain(mise, hasardCrypto));
    },
    tirer: () => jouer(regles.tirer),
    rester: () => jouer(regles.rester),
    doubler() {
      const courant = lire();
      if (!courant || !regles.peutDoubler(courant) || !debiter(courant.mise)) return;
      appliquer(regles.doubler(courant));
    },
    nouvelleMain: () => ecrire(null),
  };
}
