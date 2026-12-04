import { createHash, timingSafeEqual } from 'crypto';

const empreinte = (texte: string) => createHash('sha256').update(texte).digest();

/**
 * Vérifie l'en-tête « Authorization: Bearer <jeton> ».
 * Sans jeton configuré côté serveur, l'écriture reste fermée.
 * Comparaison en temps constant (empreintes de même taille) : pas de fuite par le timing.
 */
export function jetonValide(
  entete: string | string[] | undefined,
  attendu: string | undefined,
): boolean {
  if (!attendu || typeof entete !== 'string') return false;
  const [schema, valeur] = entete.trim().split(/\s+/);
  if (schema?.toLowerCase() !== 'bearer' || !valeur) return false;
  return timingSafeEqual(empreinte(valeur), empreinte(attendu));
}
