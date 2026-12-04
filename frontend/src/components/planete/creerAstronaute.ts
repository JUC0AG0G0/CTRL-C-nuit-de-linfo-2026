import * as THREE from 'three';

export function creerAstronaute(forme = new THREE.IcosahedronGeometry(1, 1)) {
  const blanc = new THREE.MeshStandardMaterial({ color: 0xfff5dd, flatShading: true });
  const bleu = new THREE.MeshStandardMaterial({ color: 0x2c5987, metalness: 0.15, roughness: 0.35 });
  const or = new THREE.MeshStandardMaterial({ color: 0xffbd54 });
  const astronaute = new THREE.Group();
  astronaute.name = 'astronaute-lunaire';

  function piece(materiau: THREE.Material, taille: [number, number, number], position: [number, number, number]) {
    const objet = new THREE.Mesh(forme, materiau);
    objet.scale.set(...taille);
    objet.position.set(...position);
    astronaute.add(objet);
    return objet;
  }

  piece(blanc, [0.115, 0.16, 0.083], [0, 0.24, 0]);
  piece(blanc, [0.15, 0.14, 0.134], [0, 0.44, 0.007]);
  piece(bleu, [0.112, 0.085, 0.067], [0, 0.45, 0.099]);
  piece(blanc, [0.022, 0.012, 0.007], [-0.038, 0.477, 0.154]);
  piece(or, [0.049, 0.041, 0.017], [0, 0.25, 0.079]);
  for (const sens of [-1, 1]) {
    piece(blanc, [0.048, 0.094, 0.05], [sens * 0.06, 0.082, 0]);
    piece(bleu, [0.052, 0.037, 0.077], [sens * 0.062, 0.026, 0.034]);
    piece(blanc, [0.040, 0.095, 0.044], [sens * 0.13, 0.25, 0.007])
      .rotation.z = -sens * 0.49;
  }

  return { groupe: astronaute, forme, materiaux: [blanc, bleu, or] };
}
