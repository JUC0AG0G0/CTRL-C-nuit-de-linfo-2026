import * as THREE from 'three';
import { RAYON, versVecteur } from './relief';
import { SURPRISES, type SurpriseMarine } from './surprises';

export function creerCreaturesMarines() {
  const groupe = new THREE.Group();
  const forme = new THREE.SphereGeometry(1, 10, 7);
  const mauve = new THREE.MeshStandardMaterial({ color: 0xa960de, flatShading: true });
  const azur = new THREE.MeshStandardMaterial({ color: 0x569ed8, flatShading: true });
  const encre = new THREE.MeshBasicMaterial({ color: 0x23265e });
  const blanc = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const haut = new THREE.Vector3(0, 1, 0);
  const creatures = { kraken: new THREE.Group(), baleine: new THREE.Group() };

  function ajouter(parent: THREE.Group, materiau: THREE.Material,
    taille: [number, number, number], position: [number, number, number]) {
    const piece = new THREE.Mesh(forme, materiau);
    piece.scale.set(...taille);
    piece.position.set(...position);
    parent.add(piece);
    return piece;
  }

  const { kraken, baleine } = creatures;
  ajouter(kraken, mauve, [0.095, 0.091, 0.079], [0, 0.095, 0]);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const bras = new THREE.Group();
    bras.rotation.y = angle;
    ajouter(bras, mauve, [0.031, 0.024, 0.085], [0, 0.031, 0.087]).rotation.x = -0.22;
    ajouter(bras, mauve, [0.022, 0.036, 0.032], [0, 0.065, 0.149]);
    kraken.add(bras);
  }
  for (const x of [-0.032, 0.032]) {
    ajouter(kraken, blanc, [0.025, 0.029, 0.017], [x, 0.121, 0.070]);
    ajouter(kraken, encre, [0.011, 0.014, 0.008], [x, 0.120, 0.084]);
  }

  ajouter(baleine, azur, [0.084, 0.065, 0.155], [0, 0.064, 0.02]);
  ajouter(baleine, azur, [0.04, 0.026, 0.085], [0, 0.083, -0.137]);
  for (const sens of [-1, 1]) {
    ajouter(baleine, azur, [0.067, 0.018, 0.042], [sens * 0.05, 0.092, -0.194]).rotation.y = sens * 0.35;
    ajouter(baleine, encre, [0.009, 0.012, 0.009], [sens * 0.071, 0.087, 0.082]);
  }
  ajouter(baleine, blanc, [0.018, 0.049, 0.018], [0, 0.155, 0.047]);

  const avant = new THREE.Vector3();
  const droite = new THREE.Vector3();
  const base = new THREE.Matrix4();

  /** Pose la créature debout sur la mer, à ces coordonnées. */
  function poser(objet: THREE.Group, [lon, lat]: readonly [number, number]) {
    const normale = versVecteur(lon, lat);
    avant.copy(haut).projectOnPlane(normale).normalize();
    droite.crossVectors(normale, avant);
    objet.quaternion.setFromRotationMatrix(base.makeBasis(droite, normale, avant));
    objet.rotateY(Math.PI / 12);
    objet.position.copy(normale).multiplyScalar(RAYON);
  }

  for (const id of ['kraken', 'baleine'] as const) {
    const objet = creatures[id];
    poser(objet, SURPRISES[id].position);
    objet.name = id;
    objet.visible = false;
    groupe.add(objet);
  }

  let sortie = 0;

  return {
    groupe,
    /** Montre la créature, à l’endroit cliqué (lon, lat) s’il est donné. */
    afficher(id: SurpriseMarine | null, instantane: boolean, ou?: readonly [number, number]) {
      if (id && ou) poser(creatures[id], ou);
      if (id === 'kraken' && (!kraken.visible || ou)) {
        sortie = instantane ? 1 : 0;
        kraken.position.setLength(instantane ? RAYON : RAYON - 0.24);
      }
      kraken.visible = id === 'kraken';
      baleine.visible = id === 'baleine';
    },
    animer(temps: number, dt: number) {
      if (kraken.visible) {
        sortie = Math.min(1, sortie + dt / 0.85);
        const emergence = THREE.MathUtils.smoothstep(sortie, 0, 1);
        kraken.position.setLength(RAYON - (1 - emergence) * 0.24 + emergence * 0.011 * Math.sin(temps * 2.6));
      }
      if (baleine.visible) baleine.position.setLength(RAYON + 0.015 * Math.sin(temps * 1.8));
    },
  };
}
