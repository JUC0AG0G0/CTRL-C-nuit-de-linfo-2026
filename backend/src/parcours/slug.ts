import { randomBytes } from 'crypto';
import { normaliser } from './suggestion';

const LONGUEUR_MAX = 60;

/** Suffixe aléatoire (cryptographique) pour rendre le slug unique et non devinable. */
export function suffixeAleatoire(): string {
  return randomBytes(4).toString('hex').slice(0, 6);
}

/** Retire les « - » en fin de texte (sans expression régulière ancrée, linéaire). */
function sansTiretFinal(texte: string): string {
  let fin = texte.length;
  while (fin > 0 && texte[fin - 1] === '-') fin--;
  return texte.slice(0, fin);
}

/** « L'espace & la santé ! » → « l-espace-la-sante-3f9a2c » */
export function genererSlug(titre: string, suffixe: string = suffixeAleatoire()): string {
  const mots = normaliser(titre)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const base = sansTiretFinal(mots.join('-').slice(0, LONGUEUR_MAX));
  return base ? `${base}-${suffixe}` : `visite-${suffixe}`;
}
