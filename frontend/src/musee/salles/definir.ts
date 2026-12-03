import type { OeuvreDetail, SalleRef } from '../types';

/** Champs à écrire pour une œuvre locale ; les autres prennent une valeur par défaut. */
export type OeuvreLocale = Pick<OeuvreDetail, 'slug' | 'titre' | 'annee' | 'resume' | 'description'> &
  Partial<Omit<OeuvreDetail, 'salle'>>;

/** Complète une œuvre locale (données de repli quand l'API ne répond pas). */
export function definirOeuvre(salle: SalleRef, oeuvre: OeuvreLocale): OeuvreDetail {
  return {
    domaine: null,
    origine: null,
    imageUrl: null,
    imageAlt: null,
    rare: false,
    ...oeuvre,
    salle,
  };
}
