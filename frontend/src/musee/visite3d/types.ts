import type { ConfigSalle, Oeuvre, PlacementObjet3D } from '../types';

/** Une salle dans le musée visitable ; les salles sont reliées dans l'ordre de la liste. */
export interface SalleDuMusee {
  /** Slug d'une salle du registre (`musee/salles`). */
  salle: string;
  /** Largeur (axe est-ouest) en mètres, 10 par défaut. */
  largeur?: number;
  /** Profondeur (axe nord-sud) en mètres, 8 par défaut. */
  profondeur?: number;
}

/** Configuration d'un musée visitable en 3D. */
export interface ConfigMusee {
  slug: string;
  titre: string;
  description: string;
  salles: SalleDuMusee[];
}

/** Salle chargée (config + œuvres de l'API ou locales), prête à être placée dans le plan. */
export interface SalleChargee {
  config: ConfigSalle;
  oeuvres: readonly Oeuvre[];
  largeur?: number;
  profondeur?: number;
}

/** Boîte alignée sur les axes, vue de dessus (collisions et murs). */
export interface Boite {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Piece {
  slug: string;
  nom: string;
  /** Bord ouest de la pièce. */
  x: number;
  largeur: number;
  profondeur: number;
  couleurSol: string;
}

/** Tableau accroché : centre et orientation (la face regarde vers l'intérieur de la pièce). */
export interface Tableau {
  slug: string;
  titre: string;
  annee: number | null;
  x: number;
  z: number;
  rotationY: number;
}

export interface Piedestal extends PlacementObjet3D {
  titre: string;
}

export interface Position {
  x: number;
  z: number;
}

export interface PlanMusee {
  pieces: Piece[];
  murs: Boite[];
  /** Murs + piédestaux : tout ce qui bloque le visiteur. */
  obstacles: Boite[];
  tableaux: Tableau[];
  piedestaux: Piedestal[];
  depart: Position & { angle: number };
  hauteur: number;
}
