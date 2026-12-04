import * as THREE from 'three';
import { creerAstronaute } from './creerAstronaute';

export function creerLune() {
  const groupe = new THREE.Group();
  groupe.name = 'lune';
  /** Corps de la Lune (surface + astronaute) : flotte et se balance doucement. */
  const corps = new THREE.Group();
  corps.name = 'corps-lunaire';
  const surface = new THREE.Group();
  const forme = new THREE.IcosahedronGeometry(1, 1);
  const gris = new THREE.MeshStandardMaterial({ color: 0xc3cae0, flatShading: true, roughness: 1 });
  const sombre = new THREE.MeshStandardMaterial({ color: 0x7f89a6, flatShading: true, roughness: 1 });
  const haut = new THREE.Vector3(0, 1, 0);
  const centre = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const axeCamera = new THREE.Vector3();
  const { groupe: astronaute } = creerAstronaute(forme);

  surface.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), gris));
  const crateres = [
    [-0.38, 0.33, 1, 0.19], [0.46, 0.15, 1, 0.25], [-0.13, -0.49, 1, 0.16],
    [0.32, -0.43, 1, 0.09], [-0.65, -0.13, 1, 0.10], [0.62, 0.56, 1, 0.12],
  ] as const;
  const normale = new THREE.Vector3();
  for (const [x, y, z, rayon] of crateres) {
    normale.set(x, y, z).normalize();
    const crater = new THREE.Mesh(forme, sombre);
    crater.scale.set(rayon, 0.027, rayon);
    crater.position.copy(normale).multiplyScalar(Math.sqrt(1 - rayon * rayon * 0.7));
    crater.quaternion.setFromUnitVectors(haut, normale);
    surface.add(crater);
  }

  astronaute.position.set(0.27, 0.918, 0.285);
  astronaute.rotation.z = -0.27;
  astronaute.visible = false;
  corps.add(surface, astronaute);
  groupe.add(corps);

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
    /** Lune vivante : elle flotte, se balance et ses cratères tournent lentement. */
    animer(temps: number) {
      corps.position.y = 0.07 * Math.sin(temps * 1.1);
      corps.rotation.z = 0.09 * Math.sin(temps * 0.6);
      surface.rotation.y = temps * 0.18;
    },
    afficherAstronaute(visible: boolean) {
      astronaute.visible = visible;
    },
  };
}
