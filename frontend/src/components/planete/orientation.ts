// Calculs d'orientation de la planète (sans WebGL, donc testables).
// La planète tourne d'abord autour de Y (longitude) puis de X (latitude) :
// un point (lon, lat) se retrouve face à la caméra quand
// rotation.y = -π/2 - lon et rotation.x = lat.

/** Inclinaison maximale (radians) : on ne bascule pas au-delà des pôles. */
export const INCLINAISON_MAX = 1.2;

export interface Orientation {
  /** Rotation autour de l'axe vertical (radians). */
  y: number;
  /** Inclinaison nord / sud (radians). */
  x: number;
}

const enRadians = (deg: number) => (deg * Math.PI) / 180;

/** Borne l'inclinaison entre -INCLINAISON_MAX et +INCLINAISON_MAX. */
export function bornerInclinaison(x: number): number {
  return Math.min(INCLINAISON_MAX, Math.max(-INCLINAISON_MAX, x));
}

/** Orientation qui place le point (lon, lat) face à la caméra. */
export function orientationVers(lon: number, lat: number): Orientation {
  return { y: -Math.PI / 2 - enRadians(lon), x: bornerInclinaison(enRadians(lat)) };
}

/**
 * Décale une orientation : dLon > 0 fait apparaître l'est, dLat > 0 le nord (degrés).
 */
export function decaler(base: Orientation, dLon: number, dLat: number): Orientation {
  return { y: base.y - enRadians(dLon), x: bornerInclinaison(base.x + enRadians(dLat)) };
}

/** Plus petit écart signé (dans [-π, π]) pour aller de l'angle `de` à l'angle `vers`. */
export function ecartAngle(de: number, vers: number): number {
  const tour = 2 * Math.PI;
  const ecart = (((vers - de) % tour) + tour) % tour;
  return ecart > Math.PI ? ecart - tour : ecart;
}

/**
 * Rapproche en douceur l'orientation actuelle de la cible (amorti exponentiel),
 * par le chemin le plus court. `arrivee` est vrai quand la cible est atteinte.
 */
export function approcher(
  actuelle: Orientation,
  cible: Orientation,
  dt: number,
  vitesse = 4,
): { orientation: Orientation; arrivee: boolean } {
  const dy = ecartAngle(actuelle.y, cible.y);
  const dx = cible.x - actuelle.x;
  if (Math.abs(dy) < 1e-3 && Math.abs(dx) < 1e-3) {
    return { orientation: { y: actuelle.y + dy, x: cible.x }, arrivee: true };
  }
  const k = 1 - Math.exp(-vitesse * dt);
  return { orientation: { y: actuelle.y + dy * k, x: actuelle.x + dx * k }, arrivee: false };
}
