import * as THREE from 'three';

export function creerLune() {
  const groupe = new THREE.Group();
  groupe.name = 'lune';
  const surface = new THREE.Group();
  const forme = new THREE.IcosahedronGeometry(1, 1);
  const gris = new THREE.MeshStandardMaterial({ color: 0xc3cae0, flatShading: true, roughness: 1 });
  const sombre = new THREE.MeshStandardMaterial({ color: 0x7f89a6, flatShading: true, roughness: 1 });
  const blanc = new THREE.MeshStandardMaterial({ color: 0xfff5dd, flatShading: true });
  const bleu = new THREE.MeshStandardMaterial({ color: 0x2c5987, metalness: 0.15, roughness: 0.35 });
  const or = new THREE.MeshStandardMaterial({ color: 0xffbd54 });
  const haut = new THREE.Vector3(0, 1, 0);
  const centre = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const axeCamera = new THREE.Vector3();
  const astronaute = new THREE.Group();
  astronaute.name = 'astronaute-lunaire';

  function piece(parent: THREE.Group, materiau: THREE.Material,
    taille: [number, number, number], position: [number, number, number]) {
    const objet = new THREE.Mesh(forme, materiau);
    objet.scale.set(...taille);
    objet.position.set(...position);
    parent.add(objet);
    return objet;
  }

  surface.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), gris));
  const crateres = [
    [-0.38, 0.33, 1, 0.19], [0.46, 0.15, 1, 0.25], [-0.13, -0.49, 1, 0.16],
    [0.32, -0.43, 1, 0.09], [-0.65, -0.13, 1, 0.10], [0.62, 0.56, 1, 0.12],
  ] as const;
  const normale = new THREE.Vector3();
  for (const [x, y, z, rayon] of crateres) {
    normale.set(x, y, z).normalize();
    const crater = piece(surface, sombre, [rayon, 0.027, rayon], [0, 0, 0]);
    crater.position.copy(normale).multiplyScalar(Math.sqrt(1 - rayon * rayon * 0.7));
    crater.quaternion.setFromUnitVectors(haut, normale);
  }

  piece(astronaute, blanc, [0.115, 0.16, 0.083], [0, 0.24, 0]);
  piece(astronaute, blanc, [0.15, 0.14, 0.134], [0, 0.44, 0.007]);
  piece(astronaute, bleu, [0.112, 0.085, 0.067], [0, 0.45, 0.099]);
  piece(astronaute, blanc, [0.022, 0.012, 0.007], [-0.038, 0.477, 0.154]);
  piece(astronaute, or, [0.049, 0.041, 0.017], [0, 0.25, 0.079]);
  for (const sens of [-1, 1]) {
    piece(astronaute, blanc, [0.048, 0.094, 0.05], [sens * 0.06, 0.082, 0]);
    piece(astronaute, bleu, [0.052, 0.037, 0.077], [sens * 0.062, 0.026, 0.034]);
    piece(astronaute, blanc, [0.040, 0.095, 0.044], [sens * 0.13, 0.25, 0.007])
      .rotation.z = -sens * 0.49;
  }

  astronaute.position.set(0.27, 0.918, 0.285);
  astronaute.rotation.z = -0.27;
  astronaute.visible = false;
  groupe.add(surface, astronaute);

  return {
    groupe,
    cadrer(camera: THREE.PerspectiveCamera, largeur: number, hauteur: number) {
      const bureau = largeur >= 768;
      camera.updateMatrixWorld();
      // Les coordonnées d’écran correspondent à celles du bouton accessible.
      centre.set(0.76, bureau ? -0.30 : 0.30, 0.5).unproject(camera);
      direction.copy(centre).sub(camera.position);
      const profondeur = camera.position.length() * 0.62;
      camera.getWorldDirection(axeCamera);
      groupe.position.copy(camera.position).addScaledVector(direction, profondeur / direction.dot(axeCamera));
      groupe.quaternion.copy(camera.quaternion);
      const taille = bureau ? 37 : 24;
      groupe.scale.setScalar(taille * 2 * profondeur * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / hauteur);
    },
    afficherAstronaute(visible: boolean) {
      astronaute.visible = visible;
    },
  };
}
