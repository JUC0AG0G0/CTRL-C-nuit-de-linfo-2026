import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { PLAFOND_SECOURS, SEUIL_SECOURS } from '../../economie.config';
import { useCasino } from '../../sauvegarde/CasinoContext';
import * as regles from './secours.regles';
import type { EtatSecours, Pari } from './secours.regles';

export type FinSecours = 'erreur' | 'plus-de-cartes' | 'plafond';

interface Serie {
  etat: EtatSecours;
  /** Tokens crédités depuis le début de la série. */
  gagnes: number;
  plafond: boolean;
}

export interface ControleSecours {
  /** `null` : aucune série jouée pendant la visite. Une série terminée reste affichée jusqu'à la suivante. */
  etat: EtatSecours | null;
  probabilites: { plusHaut: number; plusBas: number };
  gagnes: number;
  fin: FinSecours | null;
  /** Pas de série en cours, et le solde est sous `SEUIL_SECOURS`. */
  peutCommencer: boolean;
  commencer(): void;
  parier(pari: Pari): void;
}

/**
 * Contrôleur du mini-jeu de secours : tirage, crédits et plafond.
 * Une série commencée continue même si le solde dépasse `SEUIL_SECOURS`, jusqu'à une erreur ou au plafond.
 * Le secours n'écrit pas dans l'historique : aucun coach ne le lit.
 */
export function useSecours(): ControleSecours {
  const { solde, crediter } = useCasino();
  const { etat: serie, lire, ecrire } = useEtatJeu<Serie | null>(null);
  const enCours = serie?.etat.statut === 'en-cours';
  const peutCommencer = !enCours && solde < SEUIL_SECOURS;

  return {
    etat: serie?.etat ?? null,
    probabilites: serie ? regles.probabilites(serie.etat) : { plusHaut: 0, plusBas: 0 },
    gagnes: serie?.gagnes ?? 0,
    fin: serie?.plafond ? 'plafond' : (serie?.etat.fin ?? null),
    peutCommencer,
    commencer() {
      if (lire()?.etat.statut === 'en-cours' || !peutCommencer) return;
      ecrire({ etat: regles.commencer(hasardCrypto), gagnes: 0, plafond: false });
    },
    parier(pari) {
      const courante = lire();
      // Le pari porte sur la carte affichée : un second clic avant le re-rendu ne tire pas une autre carte
      if (!courante || courante !== serie || courante.etat.statut !== 'en-cours') return;
      const etat = regles.parier(courante.etat, pari);
      if (etat.serie === courante.etat.serie) {
        ecrire({ ...courante, etat });
        return;
      }
      const gain = regles.gainSecours(solde);
      crediter(gain);
      const plafond = solde + gain >= PLAFOND_SECOURS;
      ecrire({ etat: plafond ? { ...etat, statut: 'terminee' } : etat, gagnes: courante.gagnes + gain, plafond });
    },
  };
}
