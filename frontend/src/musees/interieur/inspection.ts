import * as THREE from 'three';

/** Rotation libre d'une œuvre (trackball par quaternions), rotation automatique, zoom borné et inertie. Sans WebGL. */

export const ZOOM_MIN = 1.6;
export const ZOOM_MAX = 5.5;
export const ZOOM_DEFAUT = 3.2;
/** Rotation (radians) par pixel glissé. */
const SENSIBILITE = 0.008;
/** Pas d'une rotation au clavier. */
export const PAS_CLAVIER = Math.PI / 12;
/** Rotation automatique autour de la verticale (rad/s) : un tour en une douzaine de secondes. */
export const VITESSE_AUTO = 0.5;
/** Après un geste, l'œuvre attend un peu avant de se remettre à tourner seule (s). */
export const PAUSE_AUTO = 2.5;

export type CommandeInspection = 'gauche' | 'droite' | 'haut' | 'bas' | 'plus' | 'moins' | 'recentrer';

export interface Inspection {
  readonly orientation: THREE.Quaternion;
  readonly distance: number;
  glisser(dx: number, dy: number, dt: number): void;
  relacher(): void;
  commande(c: CommandeInspection): void;
  zoomer(delta: number): void;
  /** Applique l'inertie puis la rotation automatique. Renvoie vrai si l'œuvre a bougé (il faut redessiner). */
  avancer(dt: number): boolean;
}

/**
 * `inertie` : l'œuvre continue sur sa lancée après un glisser.
 * `rotationAuto` : elle tourne seule doucement, sauf pendant un geste et juste après (coupée si le mouvement est réduit).
 */
export function creerInspection(options: { inertie: boolean; rotationAuto: boolean }): Inspection {
  const orientation = new THREE.Quaternion();
  let distance = ZOOM_DEFAUT;
  /** Vitesse angulaire : axe × vitesse (rad/s). */
  const vitesse = new THREE.Vector3();
  let glisse = false;
  /** Temps restant avant la reprise de la rotation automatique. */
  let attente = 0;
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
      attente = PAUSE_AUTO;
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
      attente = c === 'recentrer' ? 0 : PAUSE_AUTO;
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
      if (glisse) return false;
      if (vitesse.lengthSq() >= 1e-4) {
        tourner(vitesse.x, vitesse.y, vitesse.length() * dt);
        vitesse.multiplyScalar(Math.exp(-3.5 * dt));
        return true;
      }
      vitesse.set(0, 0, 0);
      if (!options.rotationAuto) return false;
      if (attente > 0) {
        attente -= dt;
        return false;
      }
      tourner(0, 1, VITESSE_AUTO * dt);
      return true;
    },
  };
}
