import type { Carte, CodeCarte, Couleur, Rarete, Valeur } from '../types';

export const COULEURS: readonly Couleur[] = ['pique', 'coeur', 'carreau', 'trefle'];
/** Valeurs dans l'ordre croissant : le rang d'une carte se déduit de sa position. */
export const VALEURS: readonly Valeur[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'valet', 'dame', 'roi', 'as'];
export const SYMBOLES: Record<Couleur, string> = { pique: '♠', coeur: '♥', carreau: '♦', trefle: '♣' };

const NOMS_COULEURS: Record<Couleur, string> = { pique: 'pique', coeur: 'cœur', carreau: 'carreau', trefle: 'trèfle' };
const FIGURES: readonly Valeur[] = ['valet', 'dame', 'roi'];
const VALEURS_COURTES: Partial<Record<Valeur, string>> = { valet: 'V', dame: 'D', roi: 'R', as: 'A' };

function creerCarte(valeur: Valeur, couleur: Couleur): Carte {
  return { valeur, couleur, code: `${valeur}-${couleur}` };
}

/** Les 52 cartes, dans l'ordre COULEURS × VALEURS. */
export function paquetComplet(): Carte[] {
  return COULEURS.flatMap((couleur) => VALEURS.map((valeur) => creerCarte(valeur, couleur)));
}

export function carteDepuisCode(code: CodeCarte): Carte {
  const [valeur, couleur] = code.split('-') as [Valeur, Couleur];
  return creerCarte(valeur, couleur);
}

/** Rang de 2 à 14 (l'as vaut 14). */
export function rang(valeur: Valeur): number {
  return VALEURS.indexOf(valeur) + 2;
}

/** Signe de rang(a) - rang(b) : la couleur ne départage pas. */
export function comparerCartes(a: Carte, b: Carte): number {
  return Math.sign(rang(a.valeur) - rang(b.valeur));
}

export function rarete(valeur: Valeur): Rarete {
  if (valeur === 'as') return 'legendaire';
  return FIGURES.includes(valeur) ? 'rare' : 'commune';
}

/** Nom lisible, pour les lecteurs d'écran : « as de pique », « 10 de cœur ». */
export function nomCarte(carte: Carte): string {
  return `${carte.valeur} de ${NOMS_COULEURS[carte.couleur]}`;
}

/** Valeur affichée sur la carte : « R » pour le roi, « 10 » pour le 10. */
export function valeurCourte(valeur: Valeur): string {
  return VALEURS_COURTES[valeur] ?? valeur;
}
