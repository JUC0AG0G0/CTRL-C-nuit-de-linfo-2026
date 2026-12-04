import * as THREE from 'three';
import type { ObjetDecor } from '../interieur/definition';
import { creerArcs, creerVerriere } from '../interieur/modeles/decor';
import { type Materiaux, type Piece, anneau, boite, cylindre, fusionner, piece } from '../interieur/modeles/fusion';
import type { PlanMusee, Zone } from '../interieur/types';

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

/** Décor propre au Louvre : pyramide, colimaçon, arcs de la Grande Galerie et verrière de la cour Marly. */
export function decorLouvre(plan: PlanMusee, mats: Materiaux): ObjetDecor[] {
  const objets: ObjetDecor[] = [];
  const zone = (id: string) => plan.zones.find((z) => z.id === id);
  const hall = zone('hall');
  if (hall) {
    objets.push({ zone: 'hall', toit: true, objet: creerPyramide(hall, mats) });
    const colimacon = plan.obstacles[0];
    objets.push({ objet: creerColimacon(colimacon.x, colimacon.z, hall.hauteurMur, mats, colimacon.rayon - 0.2) });
  }
  const galerie = zone('galerie');
  if (galerie) objets.push({ zone: 'galerie', toit: true, objet: creerArcs(galerie, mats) });
  const cour = zone('cour');
  if (cour) objets.push({ zone: 'cour', toit: true, objet: creerVerriere(cour, mats) });
  return objets;
}
