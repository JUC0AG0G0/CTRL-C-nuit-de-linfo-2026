import * as THREE from 'three';
import type { ObjetDecor } from '../interieur/definition';
import { hauteurSol } from '../interieur/deplacement';
import { creerMassifs, creerVerriere } from '../interieur/modeles/decor';
import { type Materiaux, type Piece, anneau, boite, boule, cone, cylindre, fusionner, piece } from '../interieur/modeles/fusion';
import type { PlanMusee, Rect, Zone } from '../interieur/types';
import { POTS, URNES } from './plan';

/**
 * Décor propre au Met, évoqué en jouet (ni plan exact, ni photo, ni logo) :
 * coupoles du Great Hall, caissons du grand escalier, puits de lumière des galeries,
 * temple de Dendour et son bassin, façade et loggia de la cour américaine.
 * Tout ce qui se répète est instancié ; le reste est fusionné par salle (un appel de dessin).
 */

const CALCAIRE = 0xe8dac0;
const CREME = 0xf8efda;
const COLONNE = 0xfff4df;
const VIOLET = 0x9b6cf0;
const GRES = 0xe2c48f;
const PI = Math.PI;

type Instance = readonly [x: number, y: number, z: number, rotY?: number];

const matrice = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const pos = new THREE.Vector3();
const UN = new THREE.Vector3(1, 1, 1);

/** Une géométrie fusionnée répétée à plusieurs endroits : un seul appel de dessin. */
export function instancier(pieces: readonly Piece[], mat: THREE.Material, instances: readonly Instance[], nom: string): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(fusionner(pieces), mat, instances.length);
  instances.forEach(([x, y, z, rotY = 0], i) => {
    quat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, rotY);
    mesh.setMatrixAt(i, matrice.compose(pos.set(x, y, z), quat, UN));
  });
  mesh.name = nom;
  return mesh;
}

const fusion = (pieces: readonly Piece[], mat: THREE.Material, nom: string) => {
  const mesh = new THREE.Mesh(fusionner(pieces), mat);
  mesh.name = nom;
  return mesh;
};

const centre = (r: Rect) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });
/** Hauteur du plafond d'une salle (son sol + la hauteur de ses murs). */
const plafond = (plan: PlanMusee, zone: Zone) => {
  const c = centre(zone.rect);
  return hauteurSol(plan, c.x, c.z) + zone.hauteurMur;
};

/** Great Hall : trois coupoles en enfilade, grands arcs, banque d'accueil ronde, urnes à bouquets. */
function decorHall(plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const { x0, x1, z0 } = zone.rect;
  const y = plafond(plan, zone);
  const pas = (x1 - x0) / 3;
  const xs = [x0 + pas / 2, x0 + pas * 1.5, x0 + pas * 2.5];
  const coupoles = instancier(
    [
      piece(new THREE.SphereGeometry(3.6, 12, 5, 0, PI * 2, 0, PI / 2), CREME),
      piece(anneau(3.6, 0.22, 4, 24), CALCAIRE, [0, 0, 0], [PI / 2, 0, 0]),
      piece(cylindre(0.55, 0.7, 0.7, 8), COLONNE, [0, 3.85, 0]),
    ],
    mats.jouet,
    xs.map((x): Instance => [x, y, 0]),
    'coupoles',
  );
  const arcs = instancier(
    [
      piece(anneau(2.7, 0.28, 5, 12, PI), COLONNE, [0, 3.4, 0]),
      piece(boite(0.6, 3.4, 0.6), COLONNE, [-2.7, 1.7, 0]),
      piece(boite(0.6, 3.4, 0.6), COLONNE, [2.7, 1.7, 0]),
    ],
    mats.jouet,
    xs.map((x): Instance => [x, 0, z0 + 0.35]),
    'arcs-hall',
  );
  const urnes = instancier(
    [
      piece(boite(1.1, 0.7, 1.1), COLONNE, [0, 0.35, 0]),
      piece(cylindre(0.55, 0.32, 0.9, 8), CALCAIRE, [0, 1.15, 0]),
      piece(boule(0.55, 0), 0x6bbf73, [0, 1.85, 0]),
      piece(boule(0.28, 0), 0xef6f8e, [0.35, 2.1, 0.15]),
      piece(boule(0.25, 0), 0xffd84d, [-0.3, 2.2, -0.1]),
      piece(boule(0.24, 0), VIOLET, [0, 2.35, 0.3]),
      piece(boule(0.22, 0), 0xff9f1c, [0.05, 2.25, -0.35]),
    ],
    mats.jouet,
    URNES.map((o): Instance => [o.x, 0, o.z]),
    'urnes',
  );
  const accueil = plan.obstacles[0];
  const banque = fusion(
    [
      piece(cylindre(1.5, 1.5, 1.05, 16), COLONNE, [accueil.x, 0.52, accueil.z]),
      piece(anneau(1.5, 0.12, 4, 24), VIOLET, [accueil.x, 1.08, accueil.z], [PI / 2, 0, 0]),
      piece(cylindre(0.9, 0.9, 1.1, 12), CALCAIRE, [accueil.x, 0.55, accueil.z]),
      piece(boite(0.5, 0.35, 0.05), 0x23265e, [accueil.x + 0.6, 1.35, accueil.z + 0.6], [0, PI / 4, 0]),
    ],
    mats.jouet,
    'accueil',
  );
  return [
    { zone: zone.id, toit: true, objet: coupoles },
    { zone: zone.id, objet: arcs },
    { zone: zone.id, objet: urnes },
    { zone: zone.id, objet: banque },
  ];
}

/** Grand escalier : plafond à caissons (poutres croisées, juste sous le plafond pour ne pas le recouper). */
function decorEscalier(plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const { x0, x1, z0, z1 } = zone.rect;
  const y = zone.hauteurMur;
  const pieces: Piece[] = [piece(boite(x1 - x0, 0.2, z1 - z0), CREME, [(x0 + x1) / 2, y + 0.5, (z0 + z1) / 2])];
  for (let x = x0; x <= x1 + 0.01; x += 2) pieces.push(piece(boite(0.3, 0.5, z1 - z0), CALCAIRE, [x, y + 0.15, (z0 + z1) / 2]));
  for (let z = z0; z <= z1 + 0.01; z += 2) pieces.push(piece(boite(x1 - x0, 0.5, 0.3), CALCAIRE, [(x0 + x1) / 2, y + 0.15, z]));
  return [{ zone: zone.id, toit: true, objet: fusion(pieces, mats.jouet, 'caissons') }];
}

/** Galeries européennes : puits de lumière au plafond (le cadre dépasse un peu de la vitre, sans face commune). */
function decorGalerie(plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const { x0, x1, z0, z1 } = zone.rect;
  const y = plafond(plan, zone);
  const puits: Instance[] = [];
  for (let x = x0 + 3; x < x1 - 1; x += 3.5) puits.push([x, y, (z0 + z1) / 2]);
  const lumiere = instancier(
    [piece(boite(1.8, 0.1, 3), 0xfff6d0), piece(boite(0.12, 0.15, 3.06), 0xd8c08a, [0, 0.04, 0])],
    mats.lumineux,
    puits,
    `puits-${zone.id}`,
  );
  return [{ zone: zone.id, toit: true, objet: lumiere }];
}

/** Aile du temple de Dendour : verrière inclinée, arbres dehors, bassin, plateforme et temple. */
function decorDendour(plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const { x1, z0, z1 } = zone.rect;
  const hauteur = zone.hauteurMur;
  const longueur = z1 - z0;
  const verriere = new THREE.Group();
  verriere.name = 'verriere-dendour';
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(longueur, hauteur * 1.1), mats.verre);
  vitre.rotation.y = -PI / 2;
  vitre.position.y = (hauteur * 1.1) / 2;
  const montants: Piece[] = [];
  for (let z = -longueur / 2; z <= longueur / 2 + 0.01; z += 2.5) montants.push(piece(boite(0.15, hauteur * 1.1, 0.15), 0x5a6a85, [0, (hauteur * 1.1) / 2, z]));
  montants.push(piece(boite(0.15, 0.15, longueur), 0x5a6a85, [0, hauteur * 0.55, 0]));
  verriere.add(vitre, new THREE.Mesh(fusionner(montants), mats.jouet));
  verriere.position.set(x1, 0, (z0 + z1) / 2);
  verriere.rotation.z = -0.28; // le mur de verre penche vers l'extérieur
  const arbres: Instance[] = [];
  for (let z = z0 + 1; z < z1; z += 3.2) arbres.push([x1 + 4 + (Math.round(z) % 2) * 2, 0, z]);
  const parc = instancier(
    [
      piece(cylindre(0.18, 0.25, 1.4, 6), 0x8a5a3c, [0, 0.7, 0]),
      piece(cone(1.3, 2.4, 7), 0x6bbf73, [0, 2.4, 0]),
      piece(cone(0.95, 1.7, 7), 0x8fd18f, [0, 3.4, 0]),
    ],
    mats.jouet,
    arbres,
    'arbres',
  );
  const [plateforme, bassin] = plan.blocs ?? [];
  const pieces: Piece[] = [];
  let eau: THREE.Mesh | null = null;
  if (bassin) {
    const c = centre(bassin);
    const l = bassin.x1 - bassin.x0;
    const p = bassin.z1 - bassin.z0;
    pieces.push(
      piece(boite(l, 0.25, 0.3), CALCAIRE, [c.x, 0.12, bassin.z0 + 0.15]),
      piece(boite(l, 0.25, 0.3), CALCAIRE, [c.x, 0.12, bassin.z1 - 0.15]),
      piece(boite(0.3, 0.25, p), CALCAIRE, [bassin.x0 + 0.15, 0.12, c.z]),
    );
    // Plan bleu légèrement brillant, sans réflexion temps réel.
    eau = new THREE.Mesh(
      new THREE.PlaneGeometry(l - 0.6, p - 0.6),
      new THREE.MeshStandardMaterial({ color: 0x6bb2c1, roughness: 0.15, metalness: 0.35, flatShading: true }),
    );
    eau.rotation.x = -PI / 2;
    eau.position.set(c.x + 0.15, 0.08, c.z);
    eau.name = 'bassin';
  }
  if (plateforme) {
    const c = centre(plateforme);
    const l = plateforme.x1 - plateforme.x0;
    const p = plateforme.z1 - plateforme.z0;
    const y = 0.6;
    pieces.push(piece(boite(l, y, p), CALCAIRE, [c.x, y / 2, c.z]));
    // Porte monumentale (pylône) à l'ouest, sanctuaire à l'est.
    const xp = plateforme.x0 + 1.5;
    pieces.push(
      piece(boite(0.9, 3.2, 0.9), GRES, [xp, y + 1.6, c.z - 1.1]),
      piece(boite(0.9, 3.2, 0.9), GRES, [xp, y + 1.6, c.z + 1.1]),
      piece(boite(1.1, 0.6, 3.3), GRES, [xp, y + 3.5, c.z]),
      piece(boite(1.2, 0.15, 3.5), 0xc9a46a, [xp, y + 3.85, c.z]),
      piece(boite(4.2, 2.6, 3.4), GRES, [plateforme.x1 - 3, y + 1.3, c.z]),
      piece(boite(4.4, 0.35, 3.6), 0xc9a46a, [plateforme.x1 - 3, y + 2.75, c.z]),
      piece(boite(0.05, 1.6, 0.9), 0x5b4128, [plateforme.x1 - 5.13, y + 0.8, c.z]),
      piece(boite(0.12, 0.5, 0.8), VIOLET, [plateforme.x1 - 5.16, y + 2.2, c.z]),
    );
  }
  const objets: ObjetDecor[] = [
    { zone: zone.id, objet: verriere },
    { zone: zone.id, objet: parc },
    { zone: zone.id, objet: fusion(pieces, mats.jouet, 'temple') },
  ];
  if (eau) objets.push({ zone: zone.id, objet: eau });
  return objets;
}

/** Cour américaine : verrière, plantes en pots, façade néoclassique et loggia aux vitraux. */
function decorCour(plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const { x0, x1, z0, z1 } = zone.rect;
  const cx = (x0 + x1) / 2;
  const facade: Piece[] = [
    piece(boite(x1 - x0 - 1, 0.6, 0.8), CALCAIRE, [cx, 0.3, z0 + 0.5]),
    piece(boite(x1 - x0 - 1, 0.6, 1), COLONNE, [cx, 4.6, z0 + 0.6]),
    // Fronton : prisme triangulaire aplati, pointe en haut.
    piece(cylindre(6.2, 6.2, 1, 3), COLONNE, [cx, 5.7, z0 + 0.6], [-PI / 2, 0, 0], [1, 1, 0.25]),
  ];
  for (let x = x0 + 1.5; x <= x1 - 1.4; x += 1.8) facade.push(piece(cylindre(0.25, 0.3, 3.7, 8), COLONNE, [x, 2.45, z0 + 0.9]));
  // Loggia à colonnes le long du mur ouest, après la porte du hall.
  const lz0 = 6.5;
  const lz1 = z1 - 1;
  for (let z = lz0; z <= lz1 + 0.01; z += 2) facade.push(piece(cylindre(0.2, 0.24, 3.2, 8), COLONNE, [x0 + 1.4, 1.6, z]));
  facade.push(piece(boite(0.6, 0.5, lz1 - lz0 + 0.8), COLONNE, [x0 + 1.4, 3.45, (lz0 + lz1) / 2]));
  const tons = [0x6bbf73, 0x4fc3f7, 0xf2c14e, VIOLET];
  const vitraux: Piece[] = [];
  for (let z = lz0 + 1, i = 0; z < lz1; z += 2, i++) {
    vitraux.push(
      piece(boite(0.06, 2, 1.4), tons[i % tons.length], [x0 + 0.2, 1.9, z]),
      piece(boule(0.35, 0), tons[(i + 2) % tons.length], [x0 + 0.24, 2.4, z], [0, 0, 0], [0.2, 1, 1]),
    );
  }
    return [
    { zone: zone.id, toit: true, objet: creerVerriere(zone, mats) },
    { zone: zone.id, objet: creerMassifs(POTS, mats) },
    { zone: zone.id, objet: fusion(facade, mats.jouet, 'facade-cour') },
    { zone: zone.id, objet: fusion(vitraux, mats.lumineux, 'vitraux') },
  ];
}

const DECORS: Readonly<Record<string, (plan: PlanMusee, zone: Zone, mats: Materiaux) => ObjetDecor[]>> = {
  hall: decorHall,
  escalier: decorEscalier,
  europe: decorGalerie,
  salon: decorGalerie,
  dendour: decorDendour,
  cour: decorCour,
};

/** Décor du Met, salle par salle (les salles sans décor propre n'ont que leurs murs et leur sol). */
export function decorMetropolitan(plan: PlanMusee, mats: Materiaux): ObjetDecor[] {
  return plan.zones.flatMap((zone) => DECORS[zone.id]?.(plan, zone, mats) ?? []);
}
