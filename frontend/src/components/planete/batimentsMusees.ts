import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Piece = readonly [
  couleur: number, x: number, y: number, z: number,
  largeur: number, hauteur: number, profondeur: number,
  forme?: 'pyramide' | 'toiture' | 'arche' | 'colonne',
];

const PIERRE = 0xffe2ab;
const VITRE = 0x65b7dc;
const OMBRE = 0x372b49;
const ROUGE = 0xc72530;
const OR = 0xf6ae30;

const BATIMENTS: Record<string, readonly Piece[]> = {
  louvre: [
    [PIERRE, 0, 0.031, -0.035, 0.14, 0.038, 0.027],
    ...[-0.056, 0.056].map((x): Piece => [PIERRE, x, 0.031, 0, 0.027, 0.038, 0.065]),
    [VITRE, 0, 0.041, 0.018, 0.063, 0.060, 0.063, 'pyramide'],
    ...[-0.032, 0.032].map((x): Piece => [VITRE, x, 0.023, 0.04, 0.018, 0.024, 0.018, 'pyramide']),
  ],
  'musee-egyptien': [
    [0xdb747a, 0, 0.032, 0, 0.136, 0.04, 0.046],
    [0xef8d8a, 0, 0.049, 0.019, 0.047, 0.073, 0.024],
    [PIERRE, 0, 0.044, 0.032, 0.031, 0.053, 0.004, 'arche'],
    [OMBRE, 0, 0.039, 0.035, 0.021, 0.043, 0.004, 'arche'],
    ...[-0.05, 0.05].map((x): Piece => [OMBRE, x, 0.036, 0.024, 0.014, 0.027, 0.003, 'arche']),
    [PIERRE, 0, 0.087, 0.018, 0.048, 0.008, 0.026],
  ],
  'musee-du-palais': [
    [0xfff0d7, 0, 0.014, 0, 0.133, 0.009, 0.086],
    [0xfff0d7, 0, 0.022, 0, 0.119, 0.009, 0.074],
    [0xfff0d7, 0, 0.030, 0, 0.103, 0.009, 0.062],
    [0x852d28, 0, 0.050, -0.006, 0.089, 0.033, 0.044],
    ...[-0.038, -0.013, 0.013, 0.038].map((x): Piece => [ROUGE, x, 0.049, 0.024, 0.008, 0.029, 0.008, 'colonne']),
    [OR, 0, 0.069, 0, 0.129, 0.020, 0.081, 'toiture'],
    [ROUGE, 0, 0.081, 0, 0.080, 0.012, 0.044],
    [OR, 0, 0.093, 0, 0.104, 0.027, 0.064, 'toiture'],
  ],
  metropolitan: [
    [0xe8dac0, 0, 0.047, -0.011, 0.138, 0.059, 0.042],
    [0xf8efda, 0, 0.016, 0.029, 0.111, 0.010, 0.039],
    [0xf8efda, 0, 0.025, 0.026, 0.103, 0.010, 0.028],
    [0xf8efda, 0, 0.080, 0.004, 0.139, 0.010, 0.043],
    ...[-0.035, 0, 0.035].map((x): Piece => [OMBRE, x, 0.049, 0.011, 0.020, 0.039, 0.004, 'arche']),
    ...[-0.051, -0.018, 0.018, 0.051].map((x): Piece => [0xfff4df, x, 0.053, 0.022, 0.009, 0.049, 0.009, 'colonne']),
  ],
  masp: [
    [0x6bb2c1, 0, 0.057, 0, 0.114, 0.026, 0.051],
    ...[-0.032, 0.032].flatMap((z): Piece[] => [
      [ROUGE, 0, 0.080, z, 0.147, 0.012, 0.009],
      ...[-0.067, 0.067].map((x): Piece => [ROUGE, x, 0.044, z, 0.012, 0.075, 0.009]),
    ]),
    ...[-0.038, -0.019, 0, 0.019, 0.038].map((x): Piece => [OMBRE, x, 0.056, 0.026, 0.003, 0.025, 0.003]),
  ],
};

function geometriePiece([couleur, x, y, z, l, h, p, forme]: Piece): THREE.BufferGeometry {
  let geometrie: THREE.BufferGeometry;
  if (forme === 'arche') {
    const contour = new THREE.Shape();
    const rayon = l / 2;
    contour.moveTo(-rayon, -h / 2);
    contour.lineTo(rayon, -h / 2);
    contour.absarc(0, h / 2 - rayon, rayon, 0, Math.PI, false);
    contour.closePath();
    geometrie = new THREE.ShapeGeometry(contour, 5);
  } else if (forme) {
    const colonne = forme === 'colonne';
    geometrie = new THREE.CylinderGeometry(forme === 'pyramide' ? 0 : forme === 'toiture' ? 0.28 : 0.5,
      colonne ? 0.5 : Math.SQRT1_2, 1, colonne ? 6 : 4);
    if (!colonne) geometrie.rotateY(Math.PI / 4);
    geometrie.scale(l, h, p);
  } else {
    geometrie = new THREE.BoxGeometry(l, h, p);
  }
  geometrie.translate(x, y, z);
  const triangles = geometrie.index ? geometrie.toNonIndexed() : geometrie;
  if (triangles !== geometrie) geometrie.dispose();
  const teinte = new THREE.Color(couleur);
  const couleurs = new Float32Array(triangles.getAttribute('position').count * 3);
  for (let i = 0; i < couleurs.length; i += 3) teinte.toArray(couleurs, i);
  triangles.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
  return triangles;
}

export function geometrieMusee(id: string): THREE.BufferGeometry {
  const pieces = BATIMENTS[id].map(geometriePiece);
  const resultat = mergeGeometries(pieces);
  pieces.forEach((piece) => piece.dispose());
  return resultat;
}
