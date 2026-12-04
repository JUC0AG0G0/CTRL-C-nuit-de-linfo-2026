import { type EtatBlackjack, valeurDure } from './blackjack.regles';

const BLACKJACK = 21;

/**
 * Probabilité de dépasser 21 en tirant, d'après ce que le joueur sait (spec §10.1).
 * Inconnues = paquet restant + carte cachée du croupier ; l'as compte 1, donc une main soft affiche souvent 0 %.
 */
export function risqueDepasser(etat: EtatBlackjack): number {
  const inconnues = [...etat.paquet, etat.croupier[1]];
  const totalDur = etat.joueur.reduce((somme, carte) => somme + valeurDure(carte.valeur), 0);
  const perdantes = inconnues.filter((carte) => totalDur + valeurDure(carte.valeur) > BLACKJACK);
  return perdantes.length / inconnues.length;
}
