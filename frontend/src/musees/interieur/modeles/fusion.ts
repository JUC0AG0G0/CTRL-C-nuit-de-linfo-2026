import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Triplet = readonly [number, number, number];

/** Une forme simple, colorée et placée, à fusionner avec d'autres en une seule géométrie (un seul appel de dessin). */
export interface Piece {
  geo: THREE.BufferGeometry;
  couleur: number;
  pos?: Triplet;
  rot?: Triplet;
  ech?: number | Triplet;
}

export const boite = (l: number, h: number, p: number) => new THREE.BoxGeometry(l, h, p);
export const boule = (r: number, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
export const cylindre = (haut: number, bas: number, h: number, segments = 8) =>
  new THREE.CylinderGeometry(haut, bas, h, segments);
export const cone = (r: number, h: number, segments = 6) => new THREE.ConeGeometry(r, h, segments);
export const anneau = (r: number, tube: number, radiaux = 6, tubulaires = 16, arc = Math.PI * 2) =>
  new THREE.TorusGeometry(r, tube, radiaux, tubulaires, arc);
export const piece = (geo: THREE.BufferGeometry, couleur: number, pos?: Triplet, rot?: Triplet, ech?: number | Triplet): Piece => ({
  geo,
  couleur,
  pos,
  rot,
  ech,
});

const matrice = new THREE.Matrix4();
const quaternion = new THREE.Quaternion();
const euler = new THREE.Euler();
const position = new THREE.Vector3();
const echelle = new THREE.Vector3();

/** Fusionne des pièces en une géométrie à couleurs par sommet (attributs : position, normal, color). */
export function fusionner(pieces: readonly Piece[]): THREE.BufferGeometry {
  const parties = pieces.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    p.geo.dispose();
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    const e = p.ech ?? 1;
    echelle.set(...(typeof e === 'number' ? ([e, e, e] as const) : e));
    quaternion.setFromEuler(euler.set(...(p.rot ?? ([0, 0, 0] as const))));
    position.set(...(p.pos ?? ([0, 0, 0] as const)));
    g.applyMatrix4(matrice.compose(position, quaternion, echelle));
    const c = new THREE.Color(p.couleur);
    const n = g.getAttribute('position').count;
    const couleurs = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) couleurs.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    return g;
  });
  if (parties.length === 0) return new THREE.BufferGeometry();
  const resultat = mergeGeometries(parties, false);
  parties.forEach((g) => g.dispose());
  return resultat;
}

/** Matériaux partagés par tout le musée : une palette, pas un matériau par objet. */
export function creerMateriaux() {
  return {
    /** Objets éclairés, couleurs par sommet (Lambert : moins coûteux que Standard, même rendu « jouet »). */
    jouet: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    /** Parties lumineuses (non éclairées : elles brillent). */
    lumineux: new THREE.MeshBasicMaterial({ vertexColors: true }),
    verre: new THREE.MeshLambertMaterial({
      color: 0x9fd6f0,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    halo: new THREE.MeshBasicMaterial({
      color: 0xffd84d,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    ombre: new THREE.MeshBasicMaterial({
      color: 0x1a1d40,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    /** Pour les objets instanciés teintés par instance. */
    teinte: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  };
}

export type Materiaux = ReturnType<typeof creerMateriaux>;
