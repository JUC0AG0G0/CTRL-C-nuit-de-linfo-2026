/** Calculs de caméra (sans WebGL) : vue spectateur, murs abaissés, transitions. */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Inclinaison de la vue spectateur : en 3/4 au-dessus, pas à la verticale. */
export const INCLINAISON = (56 * Math.PI) / 180;
export const DISTANCE_DEFAUT = 9.5;
export const DISTANCE_MIN = 6;
export const DISTANCE_MAX = 15;

export const bornerDistance = (d: number) => Math.min(DISTANCE_MAX, Math.max(DISTANCE_MIN, d));

/** En portrait (mobile), la caméra recule pour garder assez de salle à l'écran. */
export const reculPortrait = (aspect: number) => (aspect < 1 ? 1 / Math.max(aspect, 0.55) : 1);

/** Position de la caméra spectateur pour regarder `cible` (la caméra est au sud, en hauteur). */
export function positionSpectateur(cible: Vec3, distance: number, inclinaison = INCLINAISON): Vec3 {
  return {
    x: cible.x,
    y: cible.y + Math.sin(inclinaison) * distance,
    z: cible.z + Math.cos(inclinaison) * distance,
  };
}

/** Rapproche `actuelle` de `visee` avec un amorti exponentiel indépendant de la fréquence d'image. */
export function amortir(actuelle: Vec3, visee: Vec3, dt: number, vitesse = 6): Vec3 {
  const k = 1 - Math.exp(-vitesse * dt);
  return {
    x: actuelle.x + (visee.x - actuelle.x) * k,
    y: actuelle.y + (visee.y - actuelle.y) * k,
    z: actuelle.z + (visee.z - actuelle.z) * k,
  };
}

/** Courbe douce (accélère puis freine) pour les transitions. */
export function adoucir(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

export function interpoler(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

/** Mur vu en plan : segment épais entre (x0, z0) et (x1, z1). */
export interface Mur {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

/**
 * Un mur est abaissé s'il se trouve entre la caméra (au sud) et le personnage :
 * mur est-ouest, un peu au sud du personnage, et assez proche en x.
 */
export function murGenant(mur: Mur, joueur: { x: number; z: number }): boolean {
  const estOuest = Math.abs(mur.z1 - mur.z0) < Math.abs(mur.x1 - mur.x0);
  if (!estOuest) return false;
  const zMur = (mur.z0 + mur.z1) / 2;
  const devant = zMur - joueur.z;
  return devant > 0.2 && devant < 9 && joueur.x > Math.min(mur.x0, mur.x1) - 6 && joueur.x < Math.max(mur.x0, mur.x1) + 6;
}

/** Point de vue à la première personne face à une œuvre (à hauteur des yeux). */
export function vueOeuvre(oeuvre: { x: number; z: number; regard: number }, sol: number, recul = 2.6): { position: Vec3; cible: Vec3 } {
  return {
    position: { x: oeuvre.x + Math.sin(oeuvre.regard) * recul, y: sol + 1.65, z: oeuvre.z + Math.cos(oeuvre.regard) * recul },
    cible: { x: oeuvre.x, y: sol + 1.35, z: oeuvre.z },
  };
}
