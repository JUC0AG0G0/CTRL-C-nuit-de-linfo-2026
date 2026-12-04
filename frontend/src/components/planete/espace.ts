import * as THREE from 'three';
import { RAYON } from './relief';

const HAUT = new THREE.Vector3(0, 1, 0);

export function creerEspace() {
  const orbites = new THREE.Group();
  const soleil = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshBasicMaterial({ color: 0xffc34d }),
  );
  const couronne = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.ShaderMaterial({
    uniforms: { temps: { value: 0 } },
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float temps;
      varying vec2 coord;
      void main() {
        float rayon = length(coord);
        float angle = atan(coord.y, coord.x + 0.00001);
        float rayons = 0.5 + 0.5 * sin(11.0 * angle + 1.6 * sin(5.0 * angle - temps * 0.6));
        float eclat = 1.0 - smoothstep(0.35, 0.94, rayon);
        gl_FragColor = vec4(1.0, 0.34 + 0.22 * eclat, 0.08, eclat * (0.32 + rayons * 0.34));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  couronne.position.z = -0.07;
  couronne.name = 'couronne-solaire';
  soleil.add(couronne);
  const reliefSolaire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.98, 3),
    new THREE.MeshBasicMaterial({ color: 0xffe98a, wireframe: true, opacity: 0.3, transparent: true }),
  );
  reliefSolaire.scale.setScalar(1.012);
  soleil.add(reliefSolaire);
  const blanc = new THREE.MeshStandardMaterial({ color: 0xf6edda, flatShading: true });
  const rouge = new THREE.MeshStandardMaterial({ color: 0xf05849, flatShading: true });
  const bleu = new THREE.MeshStandardMaterial({ color: 0x4caafa, flatShading: true });
  const satellite = new THREE.Group();
  satellite.add(new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.075, 0.06), blanc));
  const panneau = new THREE.BoxGeometry(0.080, 0.040, 0.009);
  for (const x of [-0.078, 0.078]) {
    const aile = new THREE.Mesh(panneau, bleu);
    aile.position.x = x;
    satellite.add(aile);
  }
  const fusee = new THREE.Group();
  fusee.add(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.033, 0.10, 8), blanc));
  const nez = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.05, 8), rouge);
  nez.position.y = 0.075;
  const hublot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.016, 1), bleu);
  hublot.position.set(0, 0.02, 0.026);
  fusee.add(nez, hublot);
  const aileron = new THREE.ConeGeometry(0.026, 0.064, 3);
  for (const x of [-0.028, 0.028]) {
    const piece = new THREE.Mesh(aileron, rouge);
    piece.position.set(x, -0.037, 0);
    fusee.add(piece);
  }
  soleil.name = 'soleil';
  satellite.name = 'satellite';
  fusee.name = 'fusee';
  orbites.add(satellite, fusee);
  const tangente = new THREE.Vector3();
  const cadre = new THREE.Vector3();

  function placer(objet: THREE.Group, angle: number, rayon: number, inclinaison: number) {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const pente = Math.sin(inclinaison);
    const profondeur = Math.cos(inclinaison);
    objet.position.set(cos * rayon, sin * rayon * pente, sin * rayon * profondeur);
    tangente.set(-sin, cos * pente, cos * profondeur);
    objet.quaternion.setFromUnitVectors(HAUT, tangente);
  }

  return {
    soleil,
    orbites,
    animer(temps: number) {
      couronne.material.uniforms.temps.value = temps;
      reliefSolaire.rotation.y = temps * 0.24;
      placer(satellite, temps * 0.22 - 0.30, RAYON + 0.42, 0.58);
      placer(fusee, temps * 0.29 + 2.92, RAYON + 0.47, -0.85);
    },
    cadrer(camera: THREE.PerspectiveCamera) {
      camera.updateMatrixWorld();
      soleil.position.copy(cadre.set(0.78, 0.46, 0.965).unproject(camera));
      soleil.quaternion.copy(camera.quaternion);
      soleil.scale.setScalar(Math.min(camera.aspect, 1) * 0.24);
    },
  };
}
