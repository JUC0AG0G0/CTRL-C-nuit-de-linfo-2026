import * as THREE from 'three';

/** Rayon de la planète (unités de la scène). */
export const RAYON = 1;

/** Bruit déterministe et peu coûteux, entre 0 et 1, pour le relief stylisé. */
export function bruit(v: THREE.Vector3): number {
  const s = Math.sin(v.x * 12.9898 + v.y * 78.233 + v.z * 37.719) * 43758.5453;
  const doux = (Math.sin(v.x * 5.1 + v.z * 3.7) + Math.sin(v.y * 4.3 - v.x * 2.9)) * 0.25 + 0.5;
  return (s - Math.floor(s)) * 0.4 + doux * 0.6;
}

/** Hauteur des terres au-dessus du niveau de la mer, pour un point de la sphère unité. */
export function altitudeTerre(n: THREE.Vector3): number {
  const hauteur = 0.03 + bruit(n) * 0.05;
  return hauteur - Math.max(0, hauteur - 0.0675) * 0.45;
}

/** Point de la sphère unité correspondant à (lon, lat) en degrés. */
export function versVecteur(lon: number, lat: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(lat);
  const theta = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(phi) * Math.cos(theta), Math.sin(phi), -Math.cos(phi) * Math.sin(theta));
}
