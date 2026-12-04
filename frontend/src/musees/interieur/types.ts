/** Types partagés par tous les intérieurs de musées (seules les données changent d'un musée à l'autre). */

export interface Oeuvre {
  slug: string;
  annee: number;
  domaine: string;
  titre: string;
  resume: string;
  description: string;
}

/** Rectangle au sol, en mètres (x vers l'est, z vers le sud). */
export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface Point {
  x: number;
  z: number;
}

/** Pente douce (escalier) : le sol monte de 0 à `hauteur` entre `de` et `a` sur l'axe z. */
export interface Rampe {
  de: number;
  a: number;
  hauteur: number;
}

export interface Zone {
  id: string;
  /** Nom avec article, pour les annonces (« la Grande Galerie »). */
  nom: string;
  rect: Rect;
  hauteurMur: number;
  couleurMur: number;
  couleurSol: number;
  parquet?: boolean;
  rampe?: Rampe;
}

/** Passage entre deux zones : rectangle qui chevauche le mur commun. */
export interface Porte {
  zones: readonly [string, string];
  rect: Rect;
}

/** Obstacle rond (socle, pilier, banc…). */
export interface Obstacle extends Point {
  rayon: number;
}

export interface Emplacement extends Point {
  slug: string;
  zone: string;
  /** Direction vers laquelle l'œuvre regarde (radians, 0 = vers le sud, +z). */
  regard: number;
  /** Œuvre star, derrière une vitre et une barrière (comme la Joconde). */
  vitrine?: boolean;
  /** Rayon du socle, si l'œuvre est plus large que d'habitude. */
  rayon?: number;
}

export interface Tableau extends Point {
  /** Le tableau est accroché sur un mur orienté nord-sud (true) ou est-ouest (false). */
  surMurX: boolean;
  couleur: number;
}

/** Petits éléments de décor (générés dans le code). */
export type TypeDecor = 'colonne' | 'buste' | 'vase' | 'plante' | 'tapis' | 'accueil' | 'applique' | 'potelet';

export interface Decor extends Point {
  type: TypeDecor;
  /** Rotation autour de la verticale (radians). */
  rot?: number;
  /** Couleur principale (tapis, vase…). */
  couleur?: number;
}

export interface PlanMusee {
  zones: readonly Zone[];
  portes: readonly Porte[];
  emplacements: readonly Emplacement[];
  obstacles: readonly Obstacle[];
  bancs: readonly Point[];
  tableaux: readonly Tableau[];
  decors: readonly Decor[];
  /** Points où la petite foule se tient (devant l'œuvre star). */
  foule: readonly Point[];
  depart: Point;
}
