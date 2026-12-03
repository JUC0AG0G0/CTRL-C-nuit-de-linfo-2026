/**
 * Types du musée, alignés sur les DTO du backend
 * (`backend/src/salles/salle.dto.ts` et `backend/src/oeuvres/oeuvre.dto.ts`).
 */

/** Référence courte vers la salle d'une œuvre. */
export interface SalleRef {
  slug: string;
  nom: string;
}

/** Œuvre telle que renvoyée par les listes (`GET /api/oeuvres`, `GET /api/salles/:slug`). */
export interface OeuvreResume {
  slug: string;
  titre: string;
  annee: number | null;
  resume: string;
  domaine: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  salle: SalleRef | null;
  /** Œuvre rare (absente des réponses de l'API pour l'instant). */
  rare?: boolean;
}

/** Fiche complète d'une œuvre (`GET /api/oeuvres/:slug`). */
export interface OeuvreDetail extends OeuvreResume {
  description: string;
  origine: string | null;
}

/** Une œuvre affichée dans une salle : résumé, complété par la fiche quand on l'a. */
export type Oeuvre = OeuvreResume & Partial<Pick<OeuvreDetail, 'description' | 'origine'>>;

/** Salle telle que renvoyée par `GET /api/salles`. */
export interface SalleResume {
  slug: string;
  nom: string;
  theme: string;
  description: string;
  ordre: number;
  imageUrl: string | null;
  imageAlt: string | null;
  nbOeuvres: number;
}

/** Salle et ses œuvres (`GET /api/salles/:slug`). */
export interface SalleDetail extends SalleResume {
  oeuvres: OeuvreResume[];
}

/** Réponse paginée de l'API. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  parPage: number;
}

/** Couleurs d'une salle (valeurs CSS). */
export interface ThemeSalle {
  fond: string;
  mur: string;
  accent: string;
  texte: string;
}

/** Place d'une œuvre sur le mur 2D (colonnes et lignes de la grille, à partir de 1). */
export interface PlacementMur {
  slug: string;
  colonne: number;
  ligne: number;
  /** Nombre de colonnes occupées (1 par défaut). */
  largeur?: number;
}

export type Forme3D = 'sphere' | 'cube' | 'tore' | 'cone' | 'cylindre' | 'icosaedre';

/** Œuvre posée sur un piédestal dans la vue 3D. */
export interface PlacementObjet3D {
  slug: string;
  forme: Forme3D;
  /** Couleur hexadécimale, ex. 0xffcc00. */
  couleur: number;
  /** Position du piédestal au sol [x, z]. */
  position: readonly [number, number];
}

/**
 * Configuration d'une salle : tout ce qu'il faut pour créer une nouvelle salle.
 * Voir `frontend/src/musee/README.md`.
 */
export interface ConfigSalle {
  slug: string;
  /** Données de la salle utilisées si l'API ne répond pas. */
  salle: SalleResume;
  /** Œuvres utilisées si l'API ne répond pas. */
  oeuvres: OeuvreDetail[];
  theme: ThemeSalle;
  /** Nombre de colonnes du mur. */
  colonnesMur: number;
  mur: PlacementMur[];
  objets3D: PlacementObjet3D[];
}

export type Vue = 'mur' | '3d';
