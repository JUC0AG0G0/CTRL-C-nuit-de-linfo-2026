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

/**
 * Pente douce (escalier, rampe) : le sol passe de l'altitude de la salle à `altitude + hauteur`
 * entre `de` et `a`, le long de l'axe z (par défaut) ou x. `hauteur` négative : la pente descend.
 */
export interface Rampe {
  de: number;
  a: number;
  hauteur: number;
  axe?: 'x' | 'z';
}

/** Côté d'une salle. */
export type Cote = 'nord' | 'sud' | 'est' | 'ouest';

export interface Zone {
  id: string;
  /** Nom avec article, pour les annonces (« la Grande Galerie »). */
  nom: string;
  rect: Rect;
  hauteurMur: number;
  couleurMur: number;
  couleurSol: number;
  parquet?: boolean;
  /** Altitude du sol de la salle (0 au rez-de-chaussée, plus haut à l'étage). */
  altitude?: number;
  rampe?: Rampe;
  /** Côté sans mur opaque (le décor y pose une verrière) : on ne le traverse pas pour autant. */
  murVitre?: Cote;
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

export interface PerchoirChat extends Point {
  zone: string;
  /** Direction que le chat regarde une fois assis (radians, 0 = vers le sud). */
  regard: number;
  /** Annonce lue par les lecteurs d'écran (« Un chat s'assoit au bord du bassin… »). */
  annonce: string;
}

/** Petits éléments de décor (générés dans le code). */
export type TypeDecor = 'colonne' | 'buste' | 'vase' | 'plante' | 'tapis' | 'accueil' | 'applique' | 'potelet' | 'pilier-masp' | 'volume-masp' | 'cavalete-masp' | 'maquette-masp';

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
  /** Obstacles rectangulaires (bassin, plateforme…). */
  blocs?: readonly Rect[];
  tableaux: readonly Tableau[];
  decors: readonly Decor[];
  /** Points où la petite foule se tient (devant l'œuvre star). */
  foule: readonly Point[];
  /** Points de promenade des visiteurs, en plus des œuvres (pour peupler davantage une salle). */
  flanerie?: readonly Point[];
  /** Endroit où le chat des événements va s'asseoir quand sa salle est visible (au bord d'un bassin…). */
  perchoirChat?: PerchoirChat;
  depart: Point;
}
