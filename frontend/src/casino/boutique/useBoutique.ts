import { useEffect } from 'react';
import { hasardCrypto } from '../commun/hasard';
import { useEtatJeu } from '../commun/useEtatJeu';
import { BOOSTER_DELAI_RETOURNEMENT_MS, PRIX_BOOSTER } from '../economie.config';
import { useCasino } from '../sauvegarde/CasinoContext';
import type { Carte } from '../types';
import { marquerDoublons, remboursement, tirerBooster } from './boosters';

export type PhaseBoutique = 'attente' | 'ouverture' | 'terminee';

export interface CarteOuverte {
  carte: Carte;
  /** Déjà possédée, ou déjà sortie plus tôt dans ce booster. */
  doublon: boolean;
  /** Unique dans le booster, qui peut contenir deux fois la même carte : sert de clé d'affichage. */
  cle: string;
}

export interface EtatBoutique {
  phase: PhaseBoutique;
  cartes: CarteOuverte[];
  /** Nombre de cartes déjà retournées, de 0 à `cartes.length`. */
  retournees: number;
  /** Tokens crédités pour les doublons de ce booster. */
  rembourse: number;
}

export interface ControleBoutique extends EtatBoutique {
  /** Assez de tokens, et aucun booster en cours d'ouverture. */
  peutAcheter: boolean;
  acheter(): void;
}

const ETAT_INITIAL: EtatBoutique = { phase: 'attente', cartes: [], retournees: 0, rembourse: 0 };

/**
 * Contrôleur de la boutique : débit, tirage, ajout à la collection et crédit des doublons
 * se font tous dans `acheter()`. L'ouverture animée n'affiche qu'un résultat déjà acquis :
 * quitter la page pendant le retournement ne fait rien perdre et aucun crédit n'arrive après coup.
 */
export function useBoutique(): ControleBoutique {
  const { solde, collection, debiter, ajouterCartes, crediter } = useCasino();
  const { etat, lire, ecrire } = useEtatJeu<EtatBoutique>(ETAT_INITIAL);

  // Une carte retournée par minuteur ; le nettoyage l'annule au démontage
  useEffect(() => {
    if (etat.phase !== 'ouverture') return;
    const minuteur = setTimeout(() => {
      const retournees = etat.retournees + 1;
      ecrire({ ...etat, retournees, phase: retournees < etat.cartes.length ? 'ouverture' : 'terminee' });
    }, BOOSTER_DELAI_RETOURNEMENT_MS);
    return () => clearTimeout(minuteur);
  }, [etat, ecrire]);

  return {
    ...etat,
    peutAcheter: etat.phase !== 'ouverture' && solde >= PRIX_BOOSTER,
    acheter() {
      // `lire()` voit tout de suite l'ouverture écrite par un premier clic : un double clic n'achète qu'un booster
      if (lire().phase === 'ouverture' || !debiter(PRIX_BOOSTER)) return;
      const tirees = tirerBooster(hasardCrypto);
      const codes = tirees.map((carte) => carte.code);
      const doublons = marquerDoublons(codes, collection);
      const rembourse = remboursement(ajouterCartes(codes));
      if (rembourse > 0) crediter(rembourse);
      const cartes = tirees.map((carte, i) => ({ carte, doublon: doublons[i], cle: `${carte.code}-${i}` }));
      ecrire({ phase: 'ouverture', cartes, retournees: 0, rembourse });
    },
  };
}
