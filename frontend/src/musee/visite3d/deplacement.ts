import type { Boite, Position } from './types';

/** Codes physiques (KeyboardEvent.code) : ZQSD sur AZERTY = WASD sur QWERTY. */
const AVANT = ['ArrowUp', 'KeyW'];
const ARRIERE = ['ArrowDown', 'KeyS'];
const GAUCHE = ['ArrowLeft', 'KeyA'];
const DROITE = ['ArrowRight', 'KeyD'];

export const TOUCHES_DEPLACEMENT: ReadonlySet<string> = new Set([...AVANT, ...ARRIERE, ...GAUCHE, ...DROITE]);

/** Vitesse de marche (m/s). */
export const VITESSE = 3;
/** Rayon du visiteur pour les collisions (m). */
export const RAYON_VISITEUR = 0.3;
/** Inclinaison maximale du regard vers le haut ou le bas (rad). */
export const TANGAGE_MAX = 1.3;

export interface Vue {
  angle: number;
  tangage: number;
}

const appuye = (touches: ReadonlySet<string>, codes: readonly string[]) => codes.some((c) => touches.has(c));
const axe = (touches: ReadonlySet<string>, plus: readonly string[], moins: readonly string[]) =>
  Number(appuye(touches, plus)) - Number(appuye(touches, moins));

/**
 * Déplacement voulu sur `distance` mètres selon les touches et l'angle du regard
 * (angle 0 : on regarde vers -z). En diagonale, la vitesse reste la même.
 */
export function vecteurDeplacement(touches: ReadonlySet<string>, angle: number, distance: number): Position {
  const avant = axe(touches, AVANT, ARRIERE);
  const cote = axe(touches, DROITE, GAUCHE);
  if (avant === 0 && cote === 0) return { x: 0, z: 0 };
  const norme = distance / Math.hypot(avant, cote);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return {
    x: (-sin * avant + cos * cote) * norme,
    z: (-cos * avant - sin * cote) * norme,
  };
}

/** Vrai si le disque (x, z, rayon) touche la boîte. */
export function touche(x: number, z: number, rayon: number, b: Boite): boolean {
  const px = Math.max(b.minX, Math.min(x, b.maxX));
  const pz = Math.max(b.minZ, Math.min(z, b.maxZ));
  return (x - px) ** 2 + (z - pz) ** 2 < rayon * rayon;
}

const libre = (x: number, z: number, obstacles: readonly Boite[], rayon: number) =>
  !obstacles.some((b) => touche(x, z, rayon, b));

/**
 * Applique le déplacement axe par axe : on glisse le long des murs au lieu de s'y coller.
 * Un grand déplacement est découpé en petits pas pour ne jamais traverser un mur fin.
 */
export function deplacer(
  depart: Position,
  delta: Position,
  obstacles: readonly Boite[],
  rayon = RAYON_VISITEUR,
): Position {
  const pas = Math.max(1, Math.ceil(Math.max(Math.abs(delta.x), Math.abs(delta.z)) / rayon));
  const dx = delta.x / pas;
  const dz = delta.z / pas;
  let { x, z } = depart;
  for (let i = 0; i < pas; i++) {
    if (dx !== 0 && libre(x + dx, z, obstacles, rayon)) x += dx;
    if (dz !== 0 && libre(x, z + dz, obstacles, rayon)) z += dz;
  }
  return { x, z };
}

/** Tourne le regard d'après un mouvement de souris (pixels). */
export function orienter(vue: Vue, mouvementX: number, mouvementY: number, sensibilite = 0.0025): Vue {
  const tangage = vue.tangage - mouvementY * sensibilite;
  return {
    angle: vue.angle - mouvementX * sensibilite,
    tangage: Math.max(-TANGAGE_MAX, Math.min(TANGAGE_MAX, tangage)),
  };
}
