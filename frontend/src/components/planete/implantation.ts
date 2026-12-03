import * as THREE from 'three';
import type { Musee } from './musees';
import { versVecteur } from './relief';

// Ancrages sur les terres de la carte simplifiée. Les coordonnées réelles restent dans les fiches.
const ANCRAGES: Record<string, readonly [number, number]> = {
  louvre: [22, 52],
  'musee-egyptien': [24, 23],
  'musee-du-palais': [111, 44],
  metropolitan: [-87, 43],
  masp: [-55, -18],
};

export function positionCarte(musee: Musee): readonly [number, number] {
  return ANCRAGES[musee.id] ?? [musee.lon, musee.lat];
}

const DEMI_LARGEUR = 0.075;
const DEMI_PROFONDEUR = 0.05;
const SUBDIVISIONS = 8;

export function implanterMusee(musee: Musee, terrain: THREE.Mesh, echelle: number) {
  const normale = versVecteur(...positionCarte(musee));
  const avant = new THREE.Vector3(0, 1, 0).projectOnPlane(normale).normalize();
  const droite = new THREE.Vector3().crossVectors(normale, avant);
  const orientation = new THREE.Quaternion()
    .setFromRotationMatrix(new THREE.Matrix4().makeBasis(droite, normale, avant))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 6));
  // Seules les faces au-dessus de l’emprise peuvent rencontrer ses rayons.
  const inverse = orientation.clone().invert();
  const sommetsTerrain = terrain.geometry.getAttribute('position');
  const limiteX = DEMI_LARGEUR * echelle;
  const limiteZ = DEMI_PROFONDEUR * echelle;
  const empreinte = new THREE.Box3(
    new THREE.Vector3(-limiteX, 0.9, -limiteZ),
    new THREE.Vector3(limiteX, 1.2, limiteZ),
  );
  const triangles: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
  const face = new THREE.Triangle();
  let hauteur = 0;
  for (let i = 0; i < sommetsTerrain.count; i += 3) {
    face.a.fromBufferAttribute(sommetsTerrain, i).applyQuaternion(inverse);
    face.b.fromBufferAttribute(sommetsTerrain, i + 1).applyQuaternion(inverse);
    face.c.fromBufferAttribute(sommetsTerrain, i + 2).applyQuaternion(inverse);
    if (!empreinte.intersectsTriangle(face)) continue;
    triangles.push([face.a.clone(), face.b.clone(), face.c.clone()]);
    hauteur = Math.max(hauteur, face.a.y, face.b.y, face.c.y);
  }
  const rayon = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  const contact = new THREE.Vector3();

  function mesurer(x: number, z: number) {
    rayon.origin.set(x * echelle, 2, z * echelle);
    let altitude = 0;
    for (const [a, b, c] of triangles) {
      if (rayon.intersectTriangle(a, b, c, true, contact)) altitude = Math.max(altitude, contact.y);
    }
    if (!altitude) throw new Error(`Terrain introuvable sous ${musee.nom}`);
    return altitude;
  }

  // Le dessus est horizontal et la base épouse les facettes du terrain.
  hauteur += 0.003;
  const fondation = new THREE.BoxGeometry(2 * DEMI_LARGEUR, 1, 2 * DEMI_PROFONDEUR, SUBDIVISIONS, 1, SUBDIVISIONS);
  const sommets = fondation.getAttribute('position');
  for (let i = 0; i < sommets.count; i++) {
    const y = sommets.getY(i) > 0 ? 0.011
      : (mesurer(sommets.getX(i), sommets.getZ(i)) - hauteur - 0.003) / echelle;
    sommets.setY(i, y);
  }
  fondation.computeVertexNormals();
  return { position: normale.multiplyScalar(hauteur), orientation, fondation };
}
