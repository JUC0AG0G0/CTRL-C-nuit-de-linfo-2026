import { carteDepuisCode, paquetComplet, rarete } from '../commun/cartes';
import type { Hasard } from '../commun/hasard';
import { REMBOURSEMENT_DOUBLON, TAILLE_BOOSTER, TAUX_RARETE } from '../economie.config';
import type { Carte, CodeCarte, Rarete } from '../types';

/** De la plus fréquente à la plus rare : l'ordre du cumul des taux. */
export const RARETES: readonly Rarete[] = ['commune', 'rare', 'legendaire'];

export function cartesDeRarete(r: Rarete): Carte[] {
  return paquetComplet().filter((carte) => rarete(carte.valeur) === r);
}

/**
 * Cumule les taux dans l'ordre de `RARETES`. La dernière rareté sert de repli :
 * `0.8 + 0.17` vaut `0.9700000000000001`, la somme des taux n'est donc pas forcément exactement 1.
 */
export function tirerRarete(hasard: Hasard): Rarete {
  const u = hasard.reel();
  let cumul = 0;
  for (const r of RARETES.slice(0, -1)) {
    cumul += TAUX_RARETE[r];
    if (u < cumul) return r;
  }
  return RARETES[RARETES.length - 1];
}

/** La rareté d'abord, puis une carte uniforme parmi celles de cette rareté (spec §6.3). */
export function tirerCarte(hasard: Hasard): Carte {
  const cartes = cartesDeRarete(tirerRarete(hasard));
  return cartes[hasard.entier(cartes.length)];
}

export function tirerBooster(hasard: Hasard): Carte[] {
  return Array.from({ length: TAILLE_BOOSTER }, () => tirerCarte(hasard));
}

/** Même règle que `ajouterCartes` : doublon si déjà possédée, ou déjà sortie plus tôt dans la liste. */
export function marquerDoublons(codes: readonly CodeCarte[], possedees: readonly CodeCarte[]): boolean[] {
  const vues = new Set(possedees);
  return codes.map((code) => {
    const doublon = vues.has(code);
    vues.add(code);
    return doublon;
  });
}

export function remboursement(doublons: readonly CodeCarte[]): number {
  return doublons.reduce((total, code) => total + REMBOURSEMENT_DOUBLON[rarete(carteDepuisCode(code).valeur)], 0);
}
