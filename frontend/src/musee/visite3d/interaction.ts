import * as THREE from 'three';

/** Distance maximale (m) à laquelle on peut viser une œuvre. */
export const PORTEE = 8;

/** Slug porté par l'objet ou l'un de ses parents (`userData.slug`). */
export function slugDe(objet: THREE.Object3D | null): string | null {
  for (let courant = objet; courant; courant = courant.parent) {
    const slug: unknown = courant.userData.slug;
    if (typeof slug === 'string') return slug;
  }
  return null;
}

/**
 * Œuvre visée : le premier objet touché par le rayon compte, un mur devant
 * une œuvre la cache. `ndc` vaut (0, 0) pour le centre de l'écran (le viseur).
 */
export function oeuvreVisee(
  rayon: THREE.Raycaster,
  camera: THREE.Camera,
  objets: readonly THREE.Object3D[],
  ndc: THREE.Vector2 = new THREE.Vector2(0, 0),
  portee = PORTEE,
): string | null {
  rayon.setFromCamera(ndc, camera);
  rayon.far = portee;
  const [premier] = rayon.intersectObjects(objets as THREE.Object3D[], true);
  return premier ? slugDe(premier.object) : null;
}
