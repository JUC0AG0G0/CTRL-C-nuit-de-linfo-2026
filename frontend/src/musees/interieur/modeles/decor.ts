import * as THREE from 'three';
import { RAYON_SOCLE, hauteurSol, zoneEn } from '../deplacement';
import type { Mur } from '../camera';
import type { Cote, Decor, PlanMusee, Rampe, Rect, Zone } from '../types';
import { type Materiaux, type Piece, anneau, boite, boule, cone, cylindre, fusionner, piece } from './fusion';

/** Décor commun généré depuis le plan : sols, murs, arcs, verrière, socles, bancs, tableaux, massifs. */

export const EPAISSEUR_MUR = 0.4;
/** Hauteur d'un mur abaissé (côté caméra). */
export const MUR_BAS = 0.6;

/**
 * Couches posées à plat, du plus bas au plus haut (en mètres, par rapport au sol de la salle).
 * Deux surfaces au même niveau se disputent l'affichage et scintillent : chaque couche a donc son étage,
 * assez écarté des autres pour rester net de loin, même sur un téléphone.
 */
export const COUCHES_SOL = {
  /** Dallage du dehors, sous tout le musée. */
  dehors: -0.08,
  /** Seuil des portes, sous les sols des deux salles qu'il relie. */
  seuil: -0.03,
  sol: 0,
  /** Dessus des tapis (leur bordure dorée est un peu plus basse). */
  tapis: 0.04,
  /** Ombres rondes des personnages : visibles aussi sur un tapis. */
  ombre: 0.06,
  /** Halos dorés autour des œuvres. */
  halo: 0.08,
} as const;

export interface SegmentMur extends Mur {
  /** Hauteur du haut du mur, depuis le rez-de-chaussée (altitude de la salle comprise). */
  hauteur: number;
  /** Altitude du sol au pied du mur : un mur abaissé descend jusqu'à `base + MUR_BAS`. */
  base: number;
  couleur: number;
  /**
   * Longueur ajoutée au début (x0 ou z0) et à la fin (x1 ou z1) du mur, le long de son axe :
   * + une demi-épaisseur pour fermer un coin, 0 contre un mur aligné, - une demi-épaisseur contre un mur qui le croise.
   * Ainsi deux murs ne se recouvrent jamais : pas de faces superposées qui scintillent.
   */
  prolongeDebut: number;
  prolongeFin: number;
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

const PRECISION = 0.001;
const egal = (a: number, b: number) => Math.abs(a - b) < PRECISION;

/** Morceau de mur le long d'une ligne : axe 'x' (mur est-ouest, z constant) ou 'z' (mur nord-sud, x constant). */
interface Troncon {
  axe: 'x' | 'z';
  ligne: number;
  a: number;
  b: number;
  hauteur: number;
  base: number;
  couleur: number;
}

/** Côtés des salles, troués par les portes (deux salles voisines donnent deux tronçons qui se recouvrent). */
function tronconsBruts(plan: PlanMusee): Troncon[] {
  const troncons: Troncon[] = [];
  for (const zone of plan.zones) {
    const { x0, z0, x1, z1 } = zone.rect;
    const base = zone.altitude ?? 0;
    const props = { hauteur: base + zone.hauteurMur, base, couleur: zone.couleurMur };
    const cotes: [Troncon['axe'], number, Cote, number, number][] = [
      ['x', z0, 'nord', x0, x1],
      ['x', z1, 'sud', x0, x1],
      ['z', x0, 'ouest', z0, z1],
      ['z', x1, 'est', z0, z1],
    ];
    for (const [axe, ligne, cote, a, b] of cotes.filter(([, , c]) => c !== zone.murVitre)) {
      const trous = plan.portes
        .map((p) => (axe === 'x' ? [p.rect.z0, p.rect.z1, p.rect.x0, p.rect.x1] : [p.rect.x0, p.rect.x1, p.rect.z0, p.rect.z1]))
        .filter(([l0, l1]) => l0 < ligne && l1 > ligne)
        .map(([, , t0, t1]): [number, number] => [t0, t1]);
      for (const [m0, m1] of soustraire(a, b, trous)) troncons.push({ axe, ligne, a: m0, b: m1, ...props });
    }
  }
  return troncons;
}

/**
 * Fusionne les tronçons d'une même ligne en morceaux qui ne se recouvrent pas :
 * chaque morceau prend la couleur du premier tronçon qui le couvre et monte jusqu'au plus haut.
 */
function fusionnerLigne(troncons: readonly Troncon[]): Troncon[] {
  const bornes = [...new Set(troncons.flatMap((t) => [t.a, t.b]))].sort((p, q) => p - q);
  const morceaux: Troncon[] = [];
  for (let i = 0; i + 1 < bornes.length; i++) {
    const [p, q] = [bornes[i], bornes[i + 1]];
    const couvrants = troncons.filter((t) => t.a <= p + PRECISION && t.b >= q - PRECISION);
    if (couvrants.length === 0) continue;
    const morceau = {
      ...couvrants[0],
      a: p,
      b: q,
      hauteur: Math.max(...couvrants.map((t) => t.hauteur)),
      base: Math.max(...couvrants.map((t) => t.base)),
    };
    const dernier = morceaux.at(-1);
    const memes = dernier && egal(dernier.b, p) && dernier.hauteur === morceau.hauteur && dernier.base === morceau.base && dernier.couleur === morceau.couleur;
    if (memes) dernier.b = q;
    else morceaux.push(morceau);
  }
  return morceaux;
}

/** Longueur ajoutée à l'extrémité `bout` d'un tronçon, selon les murs qui s'y rejoignent. */
function prolongement(t: Troncon, bout: number, tous: readonly Troncon[]): number {
  const demi = EPAISSEUR_MUR / 2;
  const autre = t.axe === 'x' ? 'z' : 'x';
  /** Tronçons d'un axe qui touchent le point (ligne de l'un = position sur l'autre). */
  const surLigne = (axe: Troncon['axe'], ligne: number, position: number) =>
    tous.filter((u) => u.axe === axe && egal(u.ligne, ligne) && u.a <= position + PRECISION && u.b >= position - PRECISION);
  /** Un axe « traverse » le point si un tronçon le contient ou s'il continue des deux côtés. */
  const traverse = (liste: readonly Troncon[], position: number) =>
    liste.some((u) => u.a < position - PRECISION && u.b > position + PRECISION) ||
    (liste.some((u) => egal(u.b, position)) && liste.some((u) => egal(u.a, position)));
  const memes = surLigne(t.axe, t.ligne, bout);
  const croises = surLigne(autre, bout, t.ligne);
  const nousTraversons = traverse(memes, bout);
  const ilsTraversent = traverse(croises, t.ligne);
  // Croisement en +, en T, ou mur qui continue : les murs est-ouest gardent la priorité au croisement.
  if (ilsTraversent && (!nousTraversons || t.axe === 'z')) return -demi;
  if (nousTraversons) return 0;
  if (croises.length === 0) return demi;
  // Coin en L : le plus haut des deux (est-ouest à égalité) remplit le coin, l'autre s'arrête contre lui.
  const coin = croises[0];
  const proprietaire = t.hauteur > coin.hauteur || (t.hauteur === coin.hauteur && t.axe === 'x');
  return proprietaire ? demi : -demi;
}

/** Murs de toutes les salles, troués par les portes, sans doublons ni recouvrements. */
export function segmentsMurs(plan: PlanMusee): SegmentMur[] {
  const lignes = new Map<string, Troncon[]>();
  for (const t of tronconsBruts(plan)) {
    const cle = `${t.axe}${t.ligne.toFixed(2)}`;
    lignes.set(cle, [...(lignes.get(cle) ?? []), t]);
  }
  const troncons = [...lignes.values()].flatMap(fusionnerLigne);
  return troncons.map((t) => ({
    ...(t.axe === 'x' ? { x0: t.a, x1: t.b, z0: t.ligne, z1: t.ligne } : { x0: t.ligne, x1: t.ligne, z0: t.a, z1: t.b }),
    hauteur: t.hauteur,
    base: t.base,
    couleur: t.couleur,
    prolongeDebut: prolongement(t, t.a, troncons),
    prolongeFin: prolongement(t, t.b, troncons),
  }));
}

/** Boîte occupée par un mur de hauteur `h` (en mètres, du sol du rez-de-chaussée à `h`). */
export function boiteMur(m: SegmentMur, h: number) {
  const demi = EPAISSEUR_MUR / 2;
  const estOuest = m.z0 === m.z1;
  return {
    x0: estOuest ? m.x0 - m.prolongeDebut : m.x0 - demi,
    x1: estOuest ? m.x1 + m.prolongeFin : m.x1 + demi,
    z0: estOuest ? m.z0 - demi : m.z0 - m.prolongeDebut,
    z1: estOuest ? m.z1 + demi : m.z1 + m.prolongeFin,
    y0: 0,
    y1: h,
  };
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
    const b = boiteMur(murs[i], h);
    placerBoite(mesh, i, (b.x0 + b.x1) / 2, h / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, h, b.z1 - b.z0);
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

/** Bloc de sol plein : du dessous du rez-de-chaussée jusqu'à `haut` (une salle à l'étage repose sur un socle). */
const dalle = (r: Rect, couleur: number, haut = 0): Piece =>
  piece(boite(r.x1 - r.x0, haut + 0.2, r.z1 - r.z0), couleur, [(r.x0 + r.x1) / 2, (haut - 0.2) / 2, (r.z0 + r.z1) / 2]);

/** Sol d'une salle à rampe : palier de départ, marches, palier d'arrivée, le long de l'axe de la rampe. */
function solRampe(zone: Zone & { rampe: Rampe }): Piece[] {
  const { de, a, hauteur, axe } = zone.rampe;
  const base = zone.altitude ?? 0;
  const { x0, x1, z0, z1 } = zone.rect;
  const [u0, u1] = axe === 'x' ? [x0, x1] : [z0, z1];
  /** Tranche de la salle entre u = p et u = q, de hauteur `haut`. */
  const tranche = (p: number, q: number, haut: number, couleur: number): Piece[] => {
    const [lo, hi] = [Math.min(p, q), Math.max(p, q)];
    if (hi - lo < 0.01) return [];
    return [dalle(axe === 'x' ? { x0: lo, x1: hi, z0, z1 } : { x0, x1, z0: lo, z1: hi }, couleur, haut)];
  };
  const montee = a > de;
  const pieces = [
    ...tranche(montee ? u0 : u1, de, base, zone.couleurSol),
    ...tranche(a, montee ? u1 : u0, base + hauteur, zone.couleurSol),
  ];
  const marches = 10;
  for (let i = 0; i < marches; i++) {
    const haut = base + Math.max(hauteur * i, hauteur * (i + 1)) / marches;
    const p = de + ((a - de) * i) / marches;
    const q = de + ((a - de) * (i + 1)) / marches;
    pieces.push(...tranche(p, q, haut, i % 2 ? zone.couleurSol : 0xd6c5a5));
  }
  return pieces;
}

/** Sols : pierre (avec les marches des escaliers et les rampes) et parquet texturé. Deux appels de dessin. */
export function creerSols(plan: PlanMusee, mats: Materiaux) {
  const pierre: Piece[] = [];
  const parquet: Piece[] = [];
  for (const zone of plan.zones) {
    if (zone.rampe) pierre.push(...solRampe({ ...zone, rampe: zone.rampe }));
    else (zone.parquet ? parquet : pierre).push(dalle(zone.rect, zone.couleurSol, zone.altitude ?? 0));
  }
  for (const p of plan.portes) pierre.push(dalle(p.rect, 0xe6dcc6, hauteurSol(plan, (p.rect.x0 + p.rect.x1) / 2, (p.rect.z0 + p.rect.z1) / 2) + COUCHES_SOL.seuil));

  const solPierre = new THREE.Mesh(fusionner(pierre), mats.jouet);
  solPierre.name = 'sol-pierre';

  if (parquet.length === 0) {
    const solParquet = new THREE.Mesh(new THREE.BufferGeometry(), mats.jouet);
    solParquet.name = 'sol-parquet';
    return { solPierre, solParquet };
  }

  const geoParquet = fusionner(parquet);
  // Un musée sans parquet a une géométrie vide (sans attribut de position).
  const positions = geoParquet.getAttribute('position') as THREE.BufferAttribute | undefined;
  const n = positions?.count ?? 0;
  const uv = new Float32Array(n * 2);
  for (let i = 0; positions && i < n; i++) uv.set([positions.getX(i) / 3, positions.getZ(i) / 3], i * 2);
  geoParquet.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const matParquet = new THREE.MeshLambertMaterial({ vertexColors: true, map: textureParquet() });
  const solParquet = new THREE.Mesh(geoParquet, matParquet);
  solParquet.name = 'sol-parquet';
  return { solPierre, solParquet };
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
    const sol = hauteurSol(plan, e.x, e.z);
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
    const sol = hauteurSol(plan, e.x, e.z);
    const r = e.vitrine ? 1.3 : (e.rayon ?? RAYON_SOCLE) / RAYON_SOCLE;
    mesh.setMatrixAt(i, matrice.compose(pos.set(e.x, sol + COUCHES_SOL.halo, e.z), quat.identity(), ech.set(r, 1, r)));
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
  plan.bancs.forEach((b, i) => mesh.setMatrixAt(i, matrice.compose(pos.set(b.x, hauteurSol(plan, b.x, b.z), b.z), quat.identity(), ech.set(1, 1, 1))));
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
    const y = hauteurSol(plan, t.x + dx, t.z + dz) + 2;
    placerBoite(cadres, i, t.x + dx * 0.24, y, t.z + dz * 0.24, 1, 1, 1, rot);
    placerBoite(toiles, i, t.x + dx * 0.26, y, t.z + dz * 0.26, 1, 1, 1, rot);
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

/** Massifs de plantes (pots et petits arbres), posés au sol de leur salle. */
export function creerMassifs(points: readonly { x: number; z: number }[], mats: Materiaux): THREE.Mesh {
  const pieces = points.flatMap((p) => [
    piece(cylindre(0.7, 0.55, 0.6, 8), 0xc98b4e, [p.x, 0.3, p.z]),
    piece(cone(0.85, 1.6, 7), 0x6bbf73, [p.x, 1.4, p.z]),
    piece(cone(0.6, 1.1, 7), 0x8fd18f, [p.x, 2.1, p.z]),
  ]);
  const mesh = new THREE.Mesh(fusionner(pieces), mats.jouet);
  mesh.name = 'massifs';
  return mesh;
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
    case 'pilier-masp':
      return {
        jouet: [piece(boite(0.72, 0.2, 0.72), 0xc72530, [x, 0.1, z]), piece(boite(0.48, 4.8, 0.48), 0xc72530, [x, 2.5, z]), piece(boite(0.72, 0.2, 0.72), 0xc72530, [x, 4.9, z])],
        lumineux: [],
      };
    case 'volume-masp':
      return { jouet: [], lumineux: [] };
    case 'cavalete-masp':
      return {
        jouet: [piece(boite(0.08, 2.2, 0.08), 0x65b7dc, [x, 1.1, z]), piece(boite(0.95, 1.25, 0.08), 0x65b7dc, [x, 1.45, z + 0.1]), piece(boite(0.8, 0.08, 0.18), 0xffe2ab, [x, 0.08, z])],
        lumineux: [piece(boite(0.72, 1.02, 0.025), d.couleur ?? 0xf2c14e, [x, 1.48, z + 0.15])],
      };
    case 'maquette-masp':
      return {
        jouet: [
          piece(boite(1.4, 0.12, 0.8), 0x65b7dc, [x, 0.06, z]),
          piece(boite(1.15, 0.3, 0.58), 0xffe2ab, [x, 0.27, z]),
          ...[-0.52, 0.52].flatMap((dx) =>
            [-0.24, 0.24].map((dz) => piece(boite(0.08, 0.42, 0.08), 0xc72530, [x + dx, 0.63, z + dz])),
          ),
          piece(boite(1.3, 0.08, 0.7), 0xc72530, [x, 0.9, z]),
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
          piece(boite(3.2, COUCHES_SOL.tapis - 0.015, 1.8), 0xf6ae30, [x, (COUCHES_SOL.tapis - 0.015) / 2, z], [0, r, 0]),
          piece(boite(3, COUCHES_SOL.tapis, 1.6), d.couleur ?? 0xc72530, [x, COUCHES_SOL.tapis / 2, z], [0, r, 0]),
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

/** Rehausse une pièce de `sol` mètres. */
const surSol = (p: Piece, sol: number): Piece => {
  const [x, y, z] = p.pos ?? [0, 0, 0];
  return { ...p, pos: [x, y + sol, z] };
};

/** Tout le décor en deux maillages : pièces éclairées et pièces lumineuses. */
export function creerDecors(plan: PlanMusee, mats: Materiaux): THREE.Group {
  const groupe = new THREE.Group();
  groupe.name = 'decors';
  // Chaque élément est posé sur le sol de sa salle (étage ou rampe compris).
  const parties = plan.decors.map((d) => {
    const { jouet, lumineux } = piecesDecor(d);
    const sol = hauteurSol(plan, d.x, d.z);
    return { jouet: jouet.map((p) => surSol(p, sol)), lumineux: lumineux.map((p) => surSol(p, sol)) };
  });
  groupe.add(new THREE.Mesh(fusionner(parties.flatMap((p) => p.jouet)), mats.jouet));
  const lumineux = parties.flatMap((p) => p.lumineux);
  if (lumineux.length) groupe.add(new THREE.Mesh(fusionner(lumineux), mats.lumineux));
  return groupe;
}

/** Volume suspendu du MASP, géré comme un toit pour le masquer quand la caméra est dessous. */
export function creerVolumeMasp(x: number, z: number, mats: Materiaux): THREE.Mesh {
  const volume = new THREE.Mesh(
    fusionner([
      piece(boite(10, 0.8, 10), 0xffe2ab, [x, 5.2, z]),
      piece(boite(10.2, 0.12, 10.2), 0xc72530, [x, 4.76, z]),
      piece(boite(10, 0.2, 0.28), 0xc72530, [x, 4.72, z - 4.85]),
      piece(boite(10, 0.2, 0.28), 0xc72530, [x, 4.72, z + 4.85]),
      piece(boite(0.28, 0.2, 10), 0xc72530, [x - 4.85, 4.72, z]),
      piece(boite(0.28, 0.2, 10), 0xc72530, [x + 4.85, 4.72, z]),
    ]),
    mats.jouet,
  );
  volume.name = 'volume-suspendu-masp';
  return volume;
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
  sol.position.set(cx, COUCHES_SOL.dehors, cz);
  sol.name = 'sol-exterieur';
  return sol;
}
