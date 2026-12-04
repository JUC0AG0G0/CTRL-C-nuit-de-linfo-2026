import { paquetComplet, rang } from '../../commun/cartes';
import { type Hasard, melanger } from '../../commun/hasard';
import { GAIN_SECOURS, PLAFOND_SECOURS } from '../../economie.config';
import type { Carte } from '../../types';

export type Pari = 'plus-haut' | 'plus-bas';

/** Une série de « Plus haut ou plus bas ». Pas de solde ici : le plafond se gère avec `gainSecours`. */
export interface EtatSecours {
  /** Cartes restant à tirer, la prochaine en tête. */
  paquet: Carte[];
  courante: Carte;
  precedente: Carte | null;
  /** Nombre de bonnes réponses. */
  serie: number;
  statut: 'en-cours' | 'terminee';
  fin: 'erreur' | 'plus-de-cartes' | null;
}

/** La première carte du paquet devient la carte courante. */
export function commencerDepuis(paquet: readonly Carte[]): EtatSecours {
  const [courante, ...reste] = paquet;
  return { paquet: reste, courante, precedente: null, serie: 0, statut: 'en-cours', fin: null };
}

export function commencer(hasard: Hasard): EtatSecours {
  return commencerDepuis(melanger(paquetComplet(), hasard));
}

/** Écart de rang avec la carte courante : positif si la carte est plus haute. */
const ecart = (etat: EtatSecours, carte: Carte) => rang(carte.valeur) - rang(etat.courante.valeur);

/**
 * Part des cartes restantes plus hautes (ou plus basses) parmi celles de rang différent.
 * Une égalité fait retirer la carte : c'est donc exactement la chance de gagner le pari.
 */
export function probabilites(etat: EtatSecours): { plusHaut: number; plusBas: number } {
  const ecarts = etat.paquet.map((carte) => ecart(etat, carte)).filter((e) => e !== 0);
  if (ecarts.length === 0) return { plusHaut: 0, plusBas: 0 };
  const plusHautes = ecarts.filter((e) => e > 0).length;
  return { plusHaut: plusHautes / ecarts.length, plusBas: (ecarts.length - plusHautes) / ecarts.length };
}

/** Retire les cartes égales à la courante, puis compare avec la première carte de rang différent. */
export function parier(etat: EtatSecours, pari: Pari): EtatSecours {
  if (etat.statut === 'terminee') return etat;
  const indice = etat.paquet.findIndex((carte) => ecart(etat, carte) !== 0);
  if (indice === -1) return { ...etat, paquet: [], statut: 'terminee', fin: 'plus-de-cartes' };

  const tiree = etat.paquet[indice];
  const gagne = (ecart(etat, tiree) > 0) === (pari === 'plus-haut');
  const suivant = { ...etat, paquet: etat.paquet.slice(indice + 1), courante: tiree, precedente: etat.courante };
  return gagne ? { ...suivant, serie: etat.serie + 1 } : { ...suivant, statut: 'terminee', fin: 'erreur' };
}

/** Tokens rapportés par une bonne réponse : le secours ne fait jamais dépasser `PLAFOND_SECOURS`. */
export function gainSecours(solde: number): number {
  return Math.max(0, Math.min(GAIN_SECOURS, PLAFOND_SECOURS - solde));
}
