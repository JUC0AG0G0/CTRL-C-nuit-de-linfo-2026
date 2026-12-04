import * as THREE from 'three';
import { type Materiaux, type Piece, boite, fusionner, piece } from './fusion';

/**
 * Briques communes des sculptures-jouets ; chaque musée fournit son registre (slug → modèle).
 * Chaque sculpture = au plus deux maillages : partie éclairée + partie lumineuse.
 * Base en y = 0 (posée sur le socle), tient dans un rayon d'environ 0,7 m.
 */

export interface ModeleSculpture {
  jouet: Piece[];
  lumineux?: Piece[];
}

/** Sculptures d'un musée, indexées par slug d'œuvre. */
export type RegistreSculptures = Readonly<Record<string, () => ModeleSculpture>>;

const OR = 0xf6ae30;

/** Vrai si le registre a une sculpture pour ce slug. */
export const aUneSculpture = (slug: string, registre: RegistreSculptures) => slug in registre;

/** Crée la sculpture d'une œuvre (repli : un cube doré si le slug est inconnu). */
export function creerSculpture(slug: string, mats: Materiaux, registre: RegistreSculptures): THREE.Group {
  const modele = (registre[slug] ?? (() => ({ jouet: [piece(boite(0.5, 0.5, 0.5), OR, [0, 0.25, 0])] })))();
  const groupe = new THREE.Group();
  groupe.name = `oeuvre-${slug}`;
  groupe.add(new THREE.Mesh(fusionner(modele.jouet), mats.jouet));
  if (modele.lumineux?.length) groupe.add(new THREE.Mesh(fusionner(modele.lumineux), mats.lumineux));
  return groupe;
}
