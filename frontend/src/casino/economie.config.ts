import type { Rarete, SlugMusee } from './types';

// Valeurs par défaut de l'économie du casino (spec cgi-casino.md §5 et §7)
export const SOLDE_DEPART = 100;
export const MISE_MIN = 5;
export const MISE_MAX = 50;
export const PRIX_BOOSTER = 30;
export const TAILLE_BOOSTER = 5;

export const TAUX_RARETE: Record<Rarete, number> = { commune: 0.8, rare: 0.17, legendaire: 0.03 };
export const REMBOURSEMENT_DOUBLON: Record<Rarete, number> = { commune: 2, rare: 5, legendaire: 20 };

export const SEUIL_SECOURS = 5;
export const GAIN_SECOURS = 2;
export const PLAFOND_SECOURS = 20;
export const HISTORIQUE_MAX = 50;

export const PRIX_ENTREE_MUSEE: Record<SlugMusee, number> = {
  bonneteau: 0,
  fusee: 50,
  blackjack: 100,
  bluff: 150,
  'des-menteurs': 250,
};

// Blackjack (spec §10.1) : montant crédité = mise × multiplicateur, arrondi à l'entier inférieur (décision 6)
export const BLACKJACK_MULTIPLICATEUR_VICTOIRE = 2;
export const BLACKJACK_MULTIPLICATEUR_NATUREL = 2.5;

// Fusée (spec §10.2) : point d'explosion = FACTEUR_MAISON / (1 - U), plafonné ; m(t) = e^(CROISSANCE × t), t en secondes
export const FUSEE_FACTEUR_MAISON = 0.99;
export const FUSEE_MULTIPLICATEUR_MAX = 100;
/** Le multiplicateur double en ln 2 / 0,06 ≈ 11,5 s. */
export const FUSEE_CROISSANCE = 0.06;
/** À partir de ce risque de dépasser 21, tirer déclenche une alerte du coach (spec §10.1). */
export const BLACKJACK_SEUIL_ALERTE_RISQUE = 0.5;
/** Le bot de référence de la Fusée encaisse toujours à ce multiplicateur. */
export const FUSEE_CIBLE_BOT = 1.5;
/** Nombre de derniers vols où le coach cherche la tentation de se refaire. */
export const FUSEE_FENETRE_REFAIRE = 5;
/** Le bilan (courbes et espérance) s'affiche tous les N vols de la visite. */
export const FUSEE_VOLS_BILAN = 10;

// Bonneteau (spec §10.4) : gain = mise × BONNETEAU_GAIN quand la carte est trouvée
export const BONNETEAU_GAIN = 2;
export const BONNETEAU_AUTORISER_DOUBLE = true;
/** Durée du noir pendant lequel les gobelets sont mélangés (décoratif). */
export const BONNETEAU_DUREE_NOIR_MS = 1500;
/** Le bilan du coach (taux en gardant et en changeant) s'affiche toutes les N manches de la visite. */
export const BONNETEAU_COACH_FREQUENCE = 5;
/** Nombre de « garder » de suite qui déclenche l'alerte du coach. */
export const BONNETEAU_GARDES_ALERTE = 4;
/** Nombre de parties jouées par le bouton de simulation. */
export const BONNETEAU_SIMULATIONS = 1000;

// Bluff (spec §10.3) : poker de Kuhn, chaque mise vaut une unité
export const BLUFF_UNITE = 5;
/** Paramètre de l'équilibre de Kuhn, compris entre 0 et 1/3 : bluff du valet quand l'IA ouvre. */
export const BLUFF_ALPHA = 1 / 6;
/** Réponses du joueur aux mises de l'IA à observer avant qu'elle adapte son jeu. */
export const BLUFF_ECHANTILLON_MIN = 10;
/** Au-delà de cette part de couches face à ses mises (seuil strict), l'IA bluffe plus. */
export const BLUFF_SEUIL_COUCHE = 0.6;
/** Au-delà de cette part de suivis face à ses mises (seuil strict), l'IA ne bluffe plus. */
export const BLUFF_SEUIL_SUIVI = 0.8;
/** Probabilité de miser avec le valet quand l'IA bluffe plus. */
export const BLUFF_BLUFF_MAX = 0.8;
/** Le coach du Bluff parle toutes les N manches de la visite. */
export const BLUFF_COACH_FREQUENCE = 5;

// Boutique (spec §6.3)
/** Délai entre deux cartes retournées à l'ouverture d'un booster. */
export const BOOSTER_DELAI_RETOURNEMENT_MS = 400;
// Dés menteurs (spec §10.5) : une partie = une mise ; gain = mise × DES_GAIN en cas de victoire
export const DES_GAIN = 2;
export const DES_NOMBRE = 5;
export const DES_FACES = 6;
/** L'IA crie « Menteur ! » face à une annonce dont la probabilité d'être vraie est sous ce seuil. */
export const DES_SEUIL_MENTEUR = 0.35;
/** Probabilité que l'IA surenchérisse sur une valeur absente de ses dés (bluff). */
export const DES_TAUX_BLUFF = 0.2;
/** Prix de l'indice : la probabilité que l'annonce en cours de l'IA soit vraie, vu les dés du joueur. */
export const DES_PRIX_INDICE = 1;
/** Le coach prévient le joueur qui crie « Menteur ! » face à une annonce vraie avec au moins cette probabilité. */
export const DES_SEUIL_COACH_ACCUSATION = 0.6;
/** Le coach prévient le joueur qui fait une annonce vraie avec moins que cette probabilité. */
export const DES_SEUIL_COACH_ANNONCE = 0.3;
