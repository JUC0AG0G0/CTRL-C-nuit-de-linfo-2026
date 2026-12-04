import * as THREE from 'three';
import { RAYON_SOCLE, zoneEn } from '../deplacement';
import type { Mur } from '../camera';
import type { Decor, PlanMusee, Rect, Zone } from '../types';
import { type Materiaux, type Piece, anneau, boite, boule, cylindre, fusionner, piece } from './fusion';

/** Décor du musée généré depuis le plan : sols, murs, pyramide, galerie voûtée, verrière, socles, bancs, tableaux. */

export const EPAISSEUR_MUR = 0.4;
/** Hauteur d'un mur abaissé (côté caméra). */
export const MUR_BAS = 0.6;

export interface SegmentMur extends Mur {
  hauteur: number;
  couleur: number;
}

/** Hauteur du socle d'une œuvre. */
export function hauteurSocle(e: { vitrine?: boolean; zone: string }, plan: PlanMusee): number {
  if (e.vitrine) return 0.8;
  // En haut de l'escalier, l'œuvre trône plus haut, en majesté.
  if (plan.zones.find((z) => z.id === e.zone)?.rampe) return 1;
  return 0.6;
}

/** Retire des intervalles (portes) d'un intervalle [a, b]. */
function soustraire(a: number, b: number, trous: readonly [number, number][]): [number, number][] {
  let morceaux: [number, number][] = [[a, b]];
  for (const [t0, t1] of trous) {
    morceaux = morceaux.flatMap(([m0, m1]): [number, number][] => {
      if (t1 <= m0 || t0 >= m1) return [[m0, m1]];
      const reste: [number, number][] = [];
      if (t0 > m0) reste.push([m0, t0]);
      if (t1 < m1) reste.push([t1, m1]);
      return reste;
    });
  }
  return morceaux.filter(([m0, m1]) => m1 - m0 > 0.05);
}

/** Murs de toutes les salles, troués par les portes, sans doublons. */
export function segmentsMurs(plan: PlanMusee): SegmentMur[] {
  const vus = new Set<string>();
  const murs: SegmentMur[] = [];
  const ajouter = (zone: Zone, mur: Mur) => {
    const cle = [mur.x0, mur.z0, mur.x1, mur.z1].map((n) => n.toFixed(2)).join(',');
    if (vus.has(cle)) return;
    vus.add(cle);
    murs.push({ ...mur, hauteur: zone.hauteurMur, couleur: zone.couleurMur });
  };
  for (const zone of plan.zones) {
    const { x0, z0, x1, z1 } = zone.rect;
    for (const z of [z0, z1]) {
      const trous = plan.portes.filter((p) => p.rect.z0 < z && p.rect.z1 > z).map((p): [number, number] => [p.rect.x0, p.rect.x1]);
      for (const [a, b] of soustraire(x0, x1, trous)) ajouter(zone, { x0: a, z0: z, x1: b, z1: z });
    }
    for (const x of [x0, x1]) {
      const trous = plan.portes.filter((p) => p.rect.x0 < x && p.rect.x1 > x).map((p): [number, number] => [p.rect.z0, p.rect.z1]);
      for (const [a, b] of soustraire(z0, z1, trous)) ajouter(zone, { x0: x, z0: a, x1: x, z1: b });
    }
  }
  return murs;
}

const matrice = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const pos = new THREE.Vector3();
const ech = new THREE.Vector3();

/** Place l'instance `i` d'un cube unité (1 × 1 × 1) : centre, taille, rotation autour de y. */
export function placerBoite(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, l: number, h: number, p: number, rotY = 0) {
  quat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, rotY);
  mesh.setMatrixAt(i, matrice.compose(pos.set(x, y, z), quat, ech.set(l, h, p)));
}

/** Murs : un seul maillage instancié (un appel de dessin), hauteur réglable mur par mur. */
export function creerMurs(murs: readonly SegmentMur[], mats: Materiaux) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.teinte, murs.length);
  const geo = mesh.geometry;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3).fill(1), 3));
  const hauteurs = murs.map((m) => m.hauteur);
  const couleur = new THREE.Color();
  const poser = (i: number, h: number) => {
    const m = murs[i];
    const l = Math.abs(m.x1 - m.x0) + EPAISSEUR_MUR;
    const p = Math.abs(m.z1 - m.z0) + EPAISSEUR_MUR;
    placerBoite(mesh, i, (m.x0 + m.x1) / 2, h / 2, (m.z0 + m.z1) / 2, l, h, p);
  };
  murs.forEach((m, i) => {
    poser(i, m.hauteur);
    mesh.setColorAt(i, couleur.setHex(m.couleur));
  });
  mesh.name = 'murs';
  return {
    mesh,
    /** Rapproche chaque mur de sa hauteur visée ; renvoie vrai si un mur a changé. */
    ajuster(visees: readonly number[], k: number): boolean {
      let change = false;
      visees.forEach((v, i) => {
        const h = hauteurs[i] + (v - hauteurs[i]) * k;
        if (Math.abs(h - hauteurs[i]) > 0.001) {
          hauteurs[i] = Math.abs(v - h) < 0.01 ? v : h;
          poser(i, hauteurs[i]);
          change = true;
        }
      });
      if (change) mesh.instanceMatrix.needsUpdate = true;
      return change;
    },
    hauteur: (i: number) => hauteurs[i],
  };
}

/** Texture de parquet en point de Hongrie (générée, sans canvas : gris clair teinté par la couleur du sol). */
function textureParquet(): THREE.DataTexture {
  const n = 32;
  const data = new Uint8Array(n * n * 4);
  for (let v = 0; v < n; v++) {
    for (let u = 0; u < n; u++) {
      const sens = Math.floor(u / 8) % 2 === 0 ? 1 : -1;
      const lame = Math.floor((v + sens * (u % 8)) / 4);
      const clair = [255, 226, 238][((lame % 3) + 3) % 3] - (u % 8 === 0 ? 40 : 0);
      data.set([clair, clair, clair, 255], (v * n + u) * 4);
    }
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

const dalle = (r: Rect, couleur: number, y = 0): Piece =>
  piece(boite(r.x1 - r.x0, 0.2, r.z1 - r.z0), couleur, [(r.x0 + r.x1) / 2, y - 0.1, (r.z0 + r.z1) / 2]);

/** Sols : pierre (avec les marches de l'escalier) et parquet texturé. Deux appels de dessin. */
export function creerSols(plan: PlanMusee, mats: Materiaux) {
  const pierre: Piece[] = [];
  const parquet: Piece[] = [];
  for (const zone of plan.zones) {
    const cible = zone.parquet ? parquet : pierre;
    if (!zone.rampe) {
      cible.push(dalle(zone.rect, zone.couleurSol));
      continue;
    }
    const { x0, x1, z0, z1 } = zone.rect;
    const { de, a, hauteur } = zone.rampe;
    const largeur = x1 - x0;
    const cx = (x0 + x1) / 2;
    pierre.push(dalle({ x0, x1, z0: de, z1 }, zone.couleurSol));
    const marches = 10;
    const pas = (de - a) / marches;
    for (let i = 0; i < marches; i++) {
      const haut = ((i + 1) / marches) * hauteur;
      pierre.push(piece(boite(largeur, haut, pas), i % 2 ? zone.couleurSol : 0xd6c5a5, [cx, haut / 2, de - pas * (i + 0.5)]));
    }
    pierre.push(piece(boite(largeur, hauteur, a - z0), zone.couleurSol, [cx, hauteur / 2, (a + z0) / 2]));
  }
  for (const p of plan.portes) pierre.push(dalle(p.rect, 0xe6dcc6, -0.01));

  const solPierre = new THREE.Mesh(fusionner(pierre), mats.jouet);
  solPierre.name = 'sol-pierre';

  const geoParquet = fusionner(parquet);
  const positions = geoParquet.getAttribute('position');
  const uv = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) uv.set([positions.getX(i) / 3, positions.getZ(i) / 3], i * 2);
  geoParquet.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const matParquet = new THREE.MeshLambertMaterial({ vertexColors: true, map: textureParquet() });
  const solParquet = new THREE.Mesh(geoParquet, matParquet);
  solParquet.name = 'sol-parquet';
  return { solPierre, solParquet };
}

/** Pyramide de verre au-dessus du hall : vitres légères et armature en losanges. */
export function creerPyramide(zone: Zone, mats: Materiaux): THREE.Group {
  const groupe = new THREE.Group();
  const cx = (zone.rect.x0 + zone.rect.x1) / 2;
  const cz = (zone.rect.z0 + zone.rect.z1) / 2;
  const demi = 3.6;
  const hauteur = 3.2;
  const base = zone.hauteurMur;
  const verre = new THREE.Mesh(new THREE.ConeGeometry(demi * Math.SQRT2, hauteur, 4, 1, true), mats.verre);
  verre.rotation.y = Math.PI / 4;
  verre.position.set(cx, base + hauteur / 2, cz);
  groupe.add(verre);

  const sommet = new THREE.Vector3(cx, base + hauteur, cz);
  const coins = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sz]) => new THREE.Vector3(cx + sx * demi, base, cz + sz * demi));
  const points: THREE.Vector3[] = [];
  const n = 6;
  const bary = (wa: number, wb: number, wc: number, b: THREE.Vector3, c: THREE.Vector3) =>
    new THREE.Vector3().addScaledVector(sommet, wa).addScaledVector(b, wb).addScaledVector(c, wc);
  for (let f = 0; f < 4; f++) {
    const b = coins[f];
    const c = coins[(f + 1) % 4];
    points.push(sommet, b, b, c);
    for (let i = 1; i < n; i++) {
      const s = i / n;
      // Deux familles de lignes parallèles aux arêtes : elles dessinent les losanges.
      points.push(bary(0, 1 - s, s, b, c), bary(1 - s, 0, s, b, c));
      points.push(bary(0, 1 - s, s, b, c), bary(s, 1 - s, 0, b, c));
    }
  }
  const armature = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: 0x5a6a85 }),
  );
  groupe.add(armature);
  groupe.name = 'pyramide';
  return groupe;
}

/** Escalier en colimaçon autour d'un pilier, au centre du hall. */
export function creerColimacon(x: number, z: number, hauteur: number, mats: Materiaux, rayon = 1.3): THREE.Mesh {
  const pieces: Piece[] = [piece(cylindre(0.3, 0.34, hauteur, 10), 0xfff4df, [x, hauteur / 2, z])];
  const marches = 16;
  for (let i = 0; i < marches; i++) {
    const a = i * 0.45;
    const y = (i / marches) * hauteur + 0.08;
    pieces.push(piece(boite(rayon * 0.75, 0.1, 0.4), 0xe9d9bd, [x + Math.cos(a) * rayon * 0.6, y, z + Math.sin(a) * rayon * 0.6], [0, -a, 0]));
  }
  pieces.push(piece(anneau(rayon, 0.04, 4, 32), 0x8a93a6, [x, 0.8, z], [Math.PI / 2, 0, 0]));
  const mesh = new THREE.Mesh(fusionner(pieces), mats.jouet);
  mesh.name = 'colimacon';
  return mesh;
}

/** Arcs doubleaux de la Grande Galerie (instanciés). */
export function creerArcs(zone: Zone, mats: Materiaux): THREE.InstancedMesh {
  const largeur = zone.rect.z1 - zone.rect.z0;
  const geo = fusionner([piece(anneau(largeur / 2, 0.14, 5, 14, Math.PI), 0xfff4df)]);
  const xs: number[] = [];
  for (let x = zone.rect.x0 + 1.5; x < zone.rect.x1 - 1; x += 3) xs.push(x);
  const mesh = new THREE.InstancedMesh(geo, mats.jouet, xs.length);
  xs.forEach((x, i) => {
    quat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.PI / 2);
    mesh.setMatrixAt(i, matrice.compose(pos.set(x, zone.hauteurMur, (zone.rect.z0 + zone.rect.z1) / 2), quat, ech.set(1, 1, 1)));
  });
  mesh.name = 'arcs';
  return mesh;
}

/** Armature de la verrière de la cour (poutres instanciées). */
export function creerVerriere(zone: Zone, mats: Materiaux): THREE.InstancedMesh {
  const { x0, x1, z0, z1 } = zone.rect;
  const y = zone.hauteurMur + 0.3;
  const poutres: [number, number, number, number][] = [];
  for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 4) poutres.push([(x0 + x1) / 2, z, x1 - x0, 0.18]);
  for (let x = x0; x <= x1 + 0.01; x += 4) poutres.push([x, (z0 + z1) / 2, 0.18, z1 - z0]);
  const mesh = new THREE.InstancedMesh(fusionner([piece(boite(1, 1, 1), 0x5a6a85)]), mats.jouet, poutres.length);
  poutres.forEach(([x, z, l, p], i) => placerBoite(mesh, i, x, y, z, l, 0.18, p));
  mesh.name = 'verriere';
  return mesh;
}

/** Socles des œuvres (instanciés). */
export function creerSocles(plan: PlanMusee, mats: Materiaux): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(
    fusionner([
      piece(cylindre(0.46, 0.5, 1, 8), 0xfff4df, [0, 0.5, 0]),
      piece(cylindre(0.5, 0.5, 0.06, 8), 0xf6ae30, [0, 0.97, 0]),
    ]),
    mats.jouet,
    plan.emplacements.length,
  );
  plan.emplacements.forEach((e, i) => {
    const h = hauteurSocle(e, plan);
    const sol = zoneEn(plan, e.x, e.z)?.rampe?.hauteur ?? 0;
    const large = e.vitrine ? 1.1 : (e.rayon ?? RAYON_SOCLE) / RAYON_SOCLE;
    mesh.setMatrixAt(i, matrice.compose(pos.set(e.x, sol, e.z), quat.identity(), ech.set(large, h, large)));
  });
  mesh.name = 'socles';
  return mesh;
}

/** Halos dorés au sol autour des œuvres (instanciés, opacité animée en commun). */
export function creerHalos(plan: PlanMusee, mats: Materiaux): THREE.InstancedMesh {
  const geo = new THREE.RingGeometry(0.6, 0.82, 24);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, mats.halo, plan.emplacements.length);
  plan.emplacements.forEach((e, i) => {
    const sol = zoneEn(plan, e.x, e.z)?.rampe?.hauteur ?? 0;
    const r = e.vitrine ? 1.3 : (e.rayon ?? RAYON_SOCLE) / RAYON_SOCLE;
    mesh.setMatrixAt(i, matrice.compose(pos.set(e.x, sol + 0.03, e.z), quat.identity(), ech.set(r, 1, r)));
  });
  mesh.name = 'halos';
  return mesh;
}

/** Bancs (instanciés). */
export function creerBancs(plan: PlanMusee, mats: Materiaux): THREE.InstancedMesh {
  const geo = fusionner([
    piece(boite(1.3, 0.14, 0.5), 0xc72530, [0, 0.4, 0]),
    piece(boite(0.1, 0.34, 0.42), 0x5a3a2a, [-0.55, 0.17, 0]),
    piece(boite(0.1, 0.34, 0.42), 0x5a3a2a, [0.55, 0.17, 0]),
  ]);
  const mesh = new THREE.InstancedMesh(geo, mats.jouet, plan.bancs.length);
  plan.bancs.forEach((b, i) => mesh.setMatrixAt(i, matrice.compose(pos.set(b.x, 0, b.z), quat.identity(), ech.set(1, 1, 1))));
  mesh.name = 'bancs';
  return mesh;
}

/** Direction (dx, dz) vers l'intérieur de la salle, pour décoller un tableau de son mur. */
function versInterieur(plan: PlanMusee, t: { x: number; z: number; surMurX: boolean }): [number, number] {
  if (t.surMurX) return [zoneEn(plan, t.x - 0.5, t.z) ? -1 : 1, 0];
  return [0, zoneEn(plan, t.x, t.z + 0.5) ? 1 : -1];
}

/** Tableaux aux cadres dorés : cadres et toiles instanciés (deux appels de dessin). */
export function creerTableaux(plan: PlanMusee, mats: Materiaux): THREE.Group {
  const groupe = new THREE.Group();
  const cadres = new THREE.InstancedMesh(fusionner([piece(boite(1.15, 0.85, 0.08), 0xf6ae30)]), mats.jouet, plan.tableaux.length);
  const toiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.65, 0.1), mats.teinte, plan.tableaux.length);
  const geo = toiles.geometry;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3).fill(1), 3));
  const couleur = new THREE.Color();
  plan.tableaux.forEach((t, i) => {
    const [dx, dz] = versInterieur(plan, t);
    const rot = t.surMurX ? Math.PI / 2 : 0;
    placerBoite(cadres, i, t.x + dx * 0.24, 2, t.z + dz * 0.24, 1, 1, 1, rot);
    placerBoite(toiles, i, t.x + dx * 0.26, 2, t.z + dz * 0.26, 1, 1, 1, rot);
    toiles.setColorAt(i, couleur.setHex(t.couleur));
  });
  groupe.add(cadres, toiles);
  groupe.name = 'tableaux';
  return groupe;
}

/** Vitrine, barrière et cordon devant l'œuvre star (comme la Joconde). */
export function creerVitrine(e: { x: number; z: number; regard: number }, sol: number, mats: Materiaux): THREE.Group {
  const groupe = new THREE.Group();
  const verre = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 1.2), mats.verre);
  verre.position.set(e.x, sol + 0.8 + 0.75, e.z);
  const pieces: Piece[] = [];
  const r = 1.65;
  for (let i = 0; i <= 6; i++) {
    const a = e.regard - Math.PI / 2 + (i / 6) * Math.PI;
    pieces.push(piece(cylindre(0.05, 0.07, 0.95, 6), 0xf6ae30, [e.x + Math.sin(a) * r, sol + 0.475, e.z + Math.cos(a) * r]));
  }
  pieces.push(
    piece(anneau(r, 0.035, 4, 24, Math.PI), 0xc72530, [e.x, sol + 0.85, e.z], [Math.PI / 2, 0, -e.regard]),
  );
  groupe.add(verre, new THREE.Mesh(fusionner(pieces), mats.jouet));
  groupe.name = 'vitrine';
  return groupe;
}

const MARBRE = 0xf7f3ea;

/** Pièces d'un élément de décor (« jouet » = éclairé, « lumineux » = qui brille). */
function piecesDecor(d: Decor): { jouet: Piece[]; lumineux: Piece[] } {
  const { x, z } = d;
  const r = d.rot ?? 0;
  switch (d.type) {
    case 'colonne':
      return {
        jouet: [
          piece(boite(0.6, 0.2, 0.6), MARBRE, [x, 0.1, z]),
          piece(cylindre(0.22, 0.25, 2.8, 10), MARBRE, [x, 1.6, z]),
          piece(boite(0.6, 0.22, 0.6), 0xf6ae30, [x, 3.1, z]),
        ],
        lumineux: [],
      };
    case 'buste':
      return {
        jouet: [
          piece(boite(0.45, 1, 0.45), 0xe9d9bd, [x, 0.5, z]),
          piece(boite(0.5, 0.06, 0.5), 0xf6ae30, [x, 1.02, z]),
          piece(boite(0.42, 0.22, 0.22), MARBRE, [x, 1.16, z], [0, r, 0]),
          piece(cylindre(0.07, 0.08, 0.12, 6), MARBRE, [x, 1.32, z]),
          piece(boule(0.15, 1), MARBRE, [x, 1.48, z]),
        ],
        lumineux: [],
      };
    case 'vase':
      return {
        jouet: [
          piece(cylindre(0.28, 0.3, 0.7, 8), 0xe9d9bd, [x, 0.35, z]),
          piece(cylindre(0.12, 0.16, 0.12, 8), d.couleur ?? 0x4f8ef7, [x, 0.76, z]),
          piece(boule(0.22, 1), d.couleur ?? 0x4f8ef7, [x, 0.98, z], [0, 0, 0], [1, 1.1, 1]),
          piece(cylindre(0.1, 0.08, 0.22, 8), d.couleur ?? 0x4f8ef7, [x, 1.25, z]),
          piece(anneau(0.21, 0.025, 4, 16), 0xf6ae30, [x, 0.98, z], [Math.PI / 2, 0, 0]),
        ],
        lumineux: [],
      };
    case 'plante':
      return {
        jouet: [
          piece(cylindre(0.35, 0.26, 0.45, 8), 0xc98b4e, [x, 0.22, z]),
          piece(boule(0.38, 1), 0x6bbf73, [x, 0.75, z]),
          piece(boule(0.26, 1), 0x8fd18f, [x + 0.15, 1.05, z - 0.08]),
          piece(boule(0.22, 1), 0x5aa860, [x - 0.18, 0.98, z + 0.1]),
        ],
        lumineux: [],
      };
    case 'tapis':
      return {
        jouet: [
          piece(boite(3.2, 0.03, 1.8), 0xf6ae30, [x, 0.015, z], [0, r, 0]),
          piece(boite(3, 0.04, 1.6), d.couleur ?? 0xc72530, [x, 0.02, z], [0, r, 0]),
        ],
        lumineux: [],
      };
    case 'accueil':
      return {
        jouet: [
          piece(boite(2, 1, 0.7), 0xfff4df, [x, 0.5, z], [0, r, 0]),
          piece(boite(2.1, 0.08, 0.8), 0xf6ae30, [x, 1.04, z], [0, r, 0]),
          piece(boite(0.5, 0.35, 0.05), 0x23265e, [x - 0.4, 1.26, z - 0.1], [-0.3, r, 0]),
          piece(cylindre(0.06, 0.08, 0.3, 6), 0x4f8ef7, [x + 0.6, 1.23, z]),
        ],
        lumineux: [piece(boite(0.44, 0.28, 0.02), 0x7af0ff, [x - 0.4, 1.27, z - 0.07], [-0.3, r, 0])],
      };
    case 'applique':
      return {
        jouet: [piece(boite(0.16, 0.3, 0.12), 0xf6ae30, [x, 2.7, z])],
        lumineux: [piece(boule(0.13, 1), 0xfff1a8, [x, 2.95, z])],
      };
    default:
      return {
        jouet: [
          piece(cylindre(0.05, 0.07, 0.9, 6), 0xf6ae30, [x, 0.45, z]),
          piece(boule(0.07, 0), 0xf6ae30, [x, 0.95, z]),
        ],
        lumineux: [],
      };
  }
}

/** Tout le décor en deux maillages : pièces éclairées et pièces lumineuses. */
export function creerDecors(plan: PlanMusee, mats: Materiaux): THREE.Group {
  const groupe = new THREE.Group();
  groupe.name = 'decors';
  const parties = plan.decors.map(piecesDecor);
  groupe.add(new THREE.Mesh(fusionner(parties.flatMap((p) => p.jouet)), mats.jouet));
  const lumineux = parties.flatMap((p) => p.lumineux);
  if (lumineux.length) groupe.add(new THREE.Mesh(fusionner(lumineux), mats.lumineux));
  return groupe;
}

/** Texture de dallage (générée, sans canvas) pour le sol autour du musée. */
function textureDalles(): THREE.DataTexture {
  const n = 16;
  const data = new Uint8Array(n * n * 4);
  for (let v = 0; v < n; v++) {
    for (let u = 0; u < n; u++) {
      const joint = u === 0 || v === 0;
      const teinte = joint ? 205 : 240 + ((u * 7 + v * 3) % 3) * 5;
      data.set([teinte, teinte, teinte, 255], (v * n + u) * 4);
    }
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/** Couleur du « dehors » : dallage, brouillard et fond se confondent, on ne voit jamais de vide. */
export const COULEUR_DEHORS = 0xe7d8bb;

/** Grand dallage sous et autour du musée. */
export function creerSolExterieur(plan: PlanMusee): THREE.Mesh {
  const xs = plan.zones.flatMap((z) => [z.rect.x0, z.rect.x1]);
  const zs = plan.zones.flatMap((z) => [z.rect.z0, z.rect.z1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const taille = 140;
  const geo = new THREE.PlaneGeometry(taille, taille);
  geo.rotateX(-Math.PI / 2);
  const texture = textureDalles();
  texture.repeat.set(taille / 1.5, taille / 1.5);
  const sol = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xd8c6a2, map: texture }));
  sol.position.set(cx, -0.05, cz);
  sol.name = 'sol-exterieur';
  return sol;
}
