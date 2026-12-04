import * as THREE from 'three';
import type { ObjetDecor } from '../interieur/definition';
import { type Materiaux, type Piece, boite, boule, cone, cylindre, fusionner, piece } from '../interieur/modeles/fusion';
import type { PlanMusee, Zone } from '../interieur/types';
import { COLONNES, CYPRES, ESTRADE, HORLOGES, LIONS, MARBRE, PAVILLON, PONTS, RIVIERE, ROCAILLES, ROUGE } from './plan';

/**
 * Décor propre au Musée du Palais, évoqué en jouet (ni plan exact, ni photo, ni calligraphie réelle) :
 * Porte du Méridien et son pavillon, rivière et ponts de marbre, colonnes rouges et grand fauteuil doré,
 * rocailles, cyprès, pavillon rond et mur aux dragons du jardin, horloges de la galerie.
 * Chaque salle est fusionnée en un seul maillage (un appel de dessin), plus les toits à part.
 */

const OR = 0xf6ae30;
const ROUGE_SOMBRE = 0x852d28;
const JADE = 0x3fa37a;
const BLEU_POUTRE = 0x3c6fb4;
const PIERRE = 0xa9a39a;
const PIERRE_CLAIRE = 0xd8d2c6;
const EAU = 0x65b7dc;
const ENCRE = 0x23265e;
const PI = Math.PI;

const pave = (couleur: number, x: number, z: number, l: number, p: number, h: number, y0 = 0): Piece =>
  piece(boite(l, h, p), couleur, [x, y0 + h / 2, z]);

const maillage = (pieces: readonly Piece[], mats: Materiaux, nom: string) => {
  const mesh = new THREE.Mesh(fusionner(pieces), mats.jouet);
  mesh.name = nom;
  return mesh;
};

/** Toit chinois stylisé : deux pans dorés, coins relevés, petite file de figurines sur l'arête. */
function toit(x: number, y: number, z: number, largeur: number, profondeur: number): Piece[] {
  return [
    ...[-1, 1].map((s) => piece(boite(largeur, 0.14, profondeur * 0.62), OR, [x, y + 0.5, z + s * profondeur * 0.22], [s * 0.5, 0, 0])),
    piece(boite(largeur * 0.9, 0.16, 0.16), OR, [x, y + 0.92, z]),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => piece(cone(0.12, 0.45, 4), OR, [x + (sx * largeur) / 2, y + 0.1, z + (sz * profondeur) / 2], [0, 0, -sx * 0.9])),
    ),
    ...[0, 1, 2, 3].map((i) => piece(boule(0.09, 0), JADE, [x - largeur * 0.4 + i * 0.22, y + 1.05, z])),
  ];
}

const lanterne = (x: number, y: number, z: number): Piece[] => [
  piece(boule(0.22, 1), ROUGE, [x, y, z], [0, 0, 0], [1, 1.2, 1]),
  piece(cylindre(0.1, 0.1, 0.06, 8), OR, [x, y + 0.28, z]),
  piece(cylindre(0.1, 0.1, 0.06, 8), OR, [x, y - 0.28, z]),
];

/** Lion gardien de pierre, mignon, tourné vers le sud. */
const lion = (x: number, z: number): Piece[] => [
  pave(PIERRE, x, z, 0.8, 0.8, 0.3),
  piece(boule(0.3, 1), PIERRE_CLAIRE, [x, 0.6, z]),
  piece(boule(0.26, 1), PIERRE_CLAIRE, [x, 1.05, z + 0.08]),
  piece(boule(0.3, 0), 0xb7aea0, [x, 1.08, z - 0.05]),
  piece(boule(0.04, 0), ENCRE, [x - 0.09, 1.1, z + 0.32]),
  piece(boule(0.04, 0), ENCRE, [x + 0.09, 1.1, z + 0.32]),
];

/** Porte du Méridien : massifs rouges de part et d'autre du passage, pavillon et toit doré au-dessus. */
function decorPorte(_plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const z = zone.rect.z0;
  const pieces: Piece[] = [...LIONS.flatMap((l) => lion(l.x, l.z)), ...lanterne(-2.1, 2.4, z + 0.5), ...lanterne(2.1, 2.4, z + 0.5)];
  const pavillon: Piece[] = [
    pave(ROUGE, -4.2, z, 5.4, 1.2, 4),
    pave(ROUGE, 4.2, z, 5.4, 1.2, 4),
    pave(ROUGE_SOMBRE, 0, z, 3, 1.2, 1, 3.2),
    pave(MARBRE, 0, z, 13, 1.6, 0.25, 4),
    pave(ROUGE, 0, z, 7, 1.2, 1.2, 4.25),
    ...toit(0, 5.45, z, 9, 2.6),
  ];
  return [
    { objet: maillage(pieces, mats, 'porte-meridien'), zone: zone.id },
    { objet: maillage(pavillon, mats, 'pavillon-porte'), zone: zone.id, toit: true },
  ];
}

/** Cour : rivière aux eaux d'or, cinq ponts de marbre à balustrade blanche. */
function decorCour(_plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const zc = (RIVIERE.z0 + RIVIERE.z1) / 2;
  const large = RIVIERE.z1 - RIVIERE.z0;
  const pieces: Piece[] = [
    pave(EAU, 0, zc, RIVIERE.x1 - RIVIERE.x0, large, 0.04, 0.005),
    ...PONTS.flatMap((p) => [
      pave(MARBRE, p.x, zc, p.largeur, large + 0.6, 0.12),
      ...[-1, 1].map((s) => pave(0xffffff, p.x + (s * p.largeur) / 2, zc, 0.12, large + 0.6, 0.35, 0.12)),
    ]),
  ];
  return [{ objet: maillage(pieces, mats, 'riviere'), zone: zone.id }];
}

/** Salle de l'Harmonie suprême : terrasse à trois niveaux, grand fauteuil doré, colonnes rouges, poutres peintes. */
function decorSalle(_plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const { x0, x1, z0, z1 } = ESTRADE;
  const pieces: Piece[] = [
    ...[0, 1, 2].map((i) => pave(MARBRE, (x0 + x1) / 2, (z0 + z1) / 2 - i * 0.2, x1 - x0 - i * 1.2, z1 - z0 - i * 0.4, 0.18, i * 0.18)),
    pave(OR, 0, -7.1, 1.6, 0.8, 0.6, 0.54),
    pave(OR, 0, -7.5, 1.6, 0.2, 1.4, 0.54),
    pave(ROUGE, 0, -7.4, 0.7, 0.3, 0.4, 1.4),
    pave(ROUGE, 0, 2, 2.4, 7, 0.02),
    ...COLONNES.flatMap(({ x, z }) => [
      piece(cylindre(0.3, 0.32, 4, 10), ROUGE, [x, 2, z]),
      pave(OR, x, z, 0.75, 0.75, 0.2, 4),
      pave(MARBRE, x, z, 0.75, 0.75, 0.14),
    ]),
    ...[-4.5, 4.5].map((x) => pave(BLEU_POUTRE, x, 0, 0.4, 9, 0.3, 4.2)),
    ...lanterne(-2.2, 2.8, 4.6),
    ...lanterne(2.2, 2.8, 4.6),
  ];
  return [{ objet: maillage(pieces, mats, 'salle-harmonie'), zone: zone.id }];
}

/** Jardin impérial : rocailles, cyprès tordus, pavillon rond, mur aux dragons en céramique. */
function decorJardin(_plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const nord = zone.rect.z0;
  const pieces: Piece[] = [
    pave(0xe9e2d2, -6, -12, 1.4, 7, 0.02),
    pave(0xe9e2d2, 3, -16.8, 17, 1.4, 0.02),
    ...ROCAILLES.flatMap(({ x, z, rayon }) => [
      piece(new THREE.DodecahedronGeometry(rayon, 0), PIERRE, [x, rayon * 0.55, z], [0.3, x, 0.2], [1, 0.8, 1]),
      piece(new THREE.DodecahedronGeometry(rayon * 0.5, 0), 0xc2bbb0, [x + rayon * 0.4, rayon * 1.1, z - rayon * 0.2], [0.2, z, 0.5]),
    ]),
    ...CYPRES.flatMap(({ x, z }) => [
      piece(cylindre(0.12, 0.18, 1, 6), 0x7a4b2e, [x, 0.5, z], [0, 0, 0.2]),
      piece(boule(0.6, 0), 0x2f7d55, [x + 0.15, 1.3, z]),
      piece(boule(0.45, 0), 0x2f7d55, [x - 0.2, 1.75, z + 0.1]),
    ]),
    pave(0x2f5fa8, 0, nord + 0.45, 14, 0.15, 1.8, 0.4),
    ...[-5, 0, 5].flatMap((cx, d) =>
      [0, 1, 2, 3, 4].map((i) => piece(boule(0.22 - i * 0.02, 0), [OR, 0xffffff, JADE][d], [cx - 1.6 + i * 0.75, 1.3 + Math.sin(i * 1.3) * 0.35, nord + 0.58])),
    ),
  ];
  const { x, z } = PAVILLON;
  const pavillon: Piece[] = [
    piece(cylindre(1.3, 1.4, 0.3, 12), MARBRE, [x, 0.15, z]),
    ...[0, 1, 2, 3, 4, 5].map((i) => piece(cylindre(0.09, 0.09, 2, 6), ROUGE, [x + Math.cos((i * PI) / 3) * 1.1, 1.15, z + Math.sin((i * PI) / 3) * 1.1])),
    piece(cone(1.7, 1, 12), OR, [x, 2.6, z]),
    piece(boule(0.15, 0), JADE, [x, 3.15, z]),
  ];
  return [
    { objet: maillage(pieces, mats, 'jardin-imperial'), zone: zone.id },
    { objet: maillage(pavillon, mats, 'pavillon-jardin'), zone: zone.id, toit: true },
  ];
}

/** Galerie des horloges : poutres peintes en travers, horloges anciennes adossées aux murs. */
function decorGalerie(_plan: PlanMusee, zone: Zone, mats: Materiaux): ObjetDecor[] {
  const xc = (zone.rect.x0 + zone.rect.x1) / 2;
  const largeur = zone.rect.x1 - zone.rect.x0;
  const pieces: Piece[] = [
    ...[-22, -15, -8, -1, 6].map((z, i) => pave(i % 2 ? JADE : BLEU_POUTRE, xc, z, largeur, 0.3, 0.25, 3.3)),
    ...HORLOGES.flatMap(({ x, z, murOuest }) => {
      const face = murOuest ? 0.42 : -0.42;
      return [
        pave(0x8a5a3b, x, z, 0.4, 0.7, 1.8),
        piece(cylindre(0.25, 0.25, 0.05, 16), 0xfff8e7, [x + face / 2, 1.4, z], [0, 0, PI / 2]),
        piece(boite(0.03, 0.2, 0.02), ENCRE, [x + face / 2 + Math.sign(face) * 0.03, 1.48, z]),
        piece(boite(0.03, 0.14, 0.02), ENCRE, [x + face / 2 + Math.sign(face) * 0.03, 1.4, z + 0.05], [PI / 2.5, 0, 0]),
        pave(OR, x, z, 0.45, 0.75, 0.12, 1.8),
      ];
    }),
  ];
  return [{ objet: maillage(pieces, mats, 'galerie-horloges'), zone: zone.id }];
}

const DECORS: Readonly<Record<string, (plan: PlanMusee, zone: Zone, mats: Materiaux) => ObjetDecor[]>> = {
  porte: decorPorte,
  cour: decorCour,
  salle: decorSalle,
  jardin: decorJardin,
  galerie: decorGalerie,
};

export function decorPalais(plan: PlanMusee, mats: Materiaux): ObjetDecor[] {
  return plan.zones.flatMap((zone) => DECORS[zone.id]?.(plan, zone, mats) ?? []);
}
