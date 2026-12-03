import type { Oeuvre, ThemeSalle } from '../types';

export const THEME: ThemeSalle = { fond: '#000', mur: '#111', accent: '#fc0', texte: '#fff' };

/** Œuvre minimale pour les tests. */
export function oeuvreTest(slug: string, extra: Partial<Oeuvre> = {}): Oeuvre {
  return {
    slug,
    titre: `Titre ${slug}`,
    annee: 2020,
    resume: `Résumé ${slug}`,
    domaine: null,
    imageUrl: null,
    imageAlt: null,
    salle: null,
    ...extra,
  };
}
