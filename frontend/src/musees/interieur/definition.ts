import type * as THREE from 'three';
import type { Materiaux } from './modeles/fusion';
import type { RegistreSculptures } from './modeles/sculptures';
import type { Oeuvre, PlanMusee } from './types';

/** Un objet de décor propre à un musée (coupole, verrière, temple…). */
export interface ObjetDecor {
  objet: THREE.Object3D;
  /** Salle de l'objet : il n'est affiché que si cette salle est visible (la salle du héros ou une voisine). */
  zone?: string;
  /** Toit : masqué dans sa propre salle et sous la caméra, pour ne pas cacher le héros. */
  toit?: boolean;
}

/** Fabrique le décor propre à un musée, à partir de son plan et des matériaux partagés. */
export type DecorMusee = (plan: PlanMusee, mats: Materiaux) => ObjetDecor[];

/** Tout ce qui distingue un intérieur de musée d'un autre : seules les données changent. */
export interface InterieurMusee {
  /** Identifiant du musée sur la planète (pour le retour). */
  id: string;
  nom: string;
  plan: PlanMusee;
  oeuvres: readonly Oeuvre[];
  sculptures: RegistreSculptures;
  decor?: DecorMusee;
}
