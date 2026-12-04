import * as THREE from 'three';

/** Rotation libre d'une œuvre (trackball par quaternions), zoom borné et inertie. Sans WebGL. */

export const ZOOM_MIN = 1.6;
export const ZOOM_MAX = 5.5;
export const ZOOM_DEFAUT = 3.2;
/** Rotation (radians) par pixel glissé. */
const SENSIBILITE = 0.008;
/** Pas d'une rotation au clavier. */
export const PAS_CLAVIER = Math.PI / 12;

export type CommandeInspection = 'gauche' | 'droite' | 'haut' | 'bas' | 'plus' | 'moins' | 'recentrer';

export interface Inspection {
  readonly orientation: THREE.Quaternion;
  readonly distance: number;
  glisser(dx: number, dy: number, dt: number): void;
  relacher(): void;
  commande(c: CommandeInspection): void;
  zoomer(delta: number): void;
  /** Applique l'inertie. Renvoie vrai si l'œuvre a bougé (il faut redessiner). */
  avancer(dt: number): boolean;
}

export function creerInspection(options: { inertie: boolean }): Inspection {
  const orientation = new THREE.Quaternion();
  let distance = ZOOM_DEFAUT;
  /** Vitesse angulaire : axe × vitesse (rad/s). */
  const vitesse = new THREE.Vector3();
  let glisse = false;
  const axe = new THREE.Vector3();
  const pas = new THREE.Quaternion();

  const zoomer = (delta: number) => {
    distance = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, distance + delta));
  };

  const tourner = (ax: number, ay: number, angle: number) => {
    if (angle === 0) return;
    axe.set(ax, ay, 0).normalize();
    pas.setFromAxisAngle(axe, angle);
    orientation.premultiply(pas).normalize();
  };

  return {
    orientation,
    get distance() {
      return distance;
    },
    glisser(dx, dy, dt) {
      glisse = true;
      // Glisser vers la droite fait tourner autour de l'axe vertical, vers le bas autour de l'axe horizontal.
      const angle = Math.hypot(dx, dy) * SENSIBILITE;
      tourner(dy, dx, angle);
      if (dt > 0 && angle > 0) vitesse.set(dy, dx, 0).normalize().multiplyScalar(angle / dt);
    },
    relacher() {
      glisse = false;
      if (!options.inertie) vitesse.set(0, 0, 0);
    },
    commande(c) {
      vitesse.set(0, 0, 0);
      if (c === 'gauche') tourner(0, 1, -PAS_CLAVIER);
      else if (c === 'droite') tourner(0, 1, PAS_CLAVIER);
      else if (c === 'haut') tourner(1, 0, -PAS_CLAVIER);
      else if (c === 'bas') tourner(1, 0, PAS_CLAVIER);
      else if (c === 'plus') zoomer(-0.5);
      else if (c === 'moins') zoomer(0.5);
      else {
        orientation.identity();
        distance = ZOOM_DEFAUT;
      }
    },
    zoomer,
    avancer(dt) {
      if (glisse || vitesse.lengthSq() < 1e-4) {
        if (!glisse) vitesse.set(0, 0, 0);
        return false;
      }
      const v = vitesse.length();
      tourner(vitesse.x, vitesse.y, v * dt);
      vitesse.multiplyScalar(Math.exp(-3.5 * dt));
      return true;
    },
  };
}
