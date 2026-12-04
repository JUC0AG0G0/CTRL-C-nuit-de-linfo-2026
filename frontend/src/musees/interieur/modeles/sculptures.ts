import * as THREE from 'three';
import { type Materiaux, type Piece, anneau, boite, boule, cone, cylindre, fusionner, piece } from './fusion';

/**
 * Les œuvres en sculptures-jouets, inventées et générées dans le code.
 * Chaque sculpture = au plus deux maillages : partie éclairée + partie lumineuse.
 * Base en y = 0 (posée sur le socle), tient dans un rayon d'environ 0,7 m.
 */

interface Modele {
  jouet: Piece[];
  lumineux?: Piece[];
}

const GRIS_LUNE = 0xa5a5b3;
const CRATERE = 0x7d7d8c;
const BLANC = 0xf7f7f7;
const OR = 0xf6ae30;
const ENCRE = 0x2b2d6e;
const PI = Math.PI;

const solLunaire = (): Piece[] => [
  piece(cylindre(0.6, 0.66, 0.12, 10), GRIS_LUNE, [0, 0.06, 0]),
  piece(cylindre(0.12, 0.14, 0.03, 8), CRATERE, [0.38, 0.125, 0.2]),
  piece(cylindre(0.09, 0.1, 0.03, 8), CRATERE, [-0.32, 0.125, -0.28]),
];

const astronaute = (couleur: number, x: number, y: number, inclinaison: number): Piece[] => [
  piece(cylindre(0.13, 0.15, 0.36, 8), couleur, [x, y, 0], [0, 0, inclinaison]),
  piece(boule(0.13, 1), BLANC, [x + 0.08, y + 0.27, 0]),
];

const MODELES: Record<string, () => Modele> = {
  'preuve-experimentale-matiere-noire': () => ({
    jouet: [piece(cylindre(0.47, 0.53, 0.16, 10), ENCRE, [0, 0.08, 0]), piece(boule(0.28, 1), ENCRE, [0, 0.53, 0])],
    lumineux: [piece(anneau(0.41, 0.045), 0x9b6cf0, [0, 0.53, 0], [0, 0.3, 0])],
  }),
  'nouvelle-particule-fondamentale': () => ({
    jouet: [piece(cylindre(0.35, 0.47, 0.25, 8), 0x4f8ef7, [0, 0.125, 0])],
    lumineux: [piece(boule(0.25, 0), OR, [0, 0.58, 0]), piece(boule(0.09, 0), 0xef6f8e, [0.35, 0.86, 0])],
  }),
  'unification-relativite-quantique': () => ({
    jouet: [piece(cylindre(0.35, 0.47, 0.2, 8), ENCRE, [0, 0.1, 0])],
    lumineux: [
      piece(anneau(0.34, 0.05), 0x4f8ef7, [-0.12, 0.58, 0], [0, 0.8, 0]),
      piece(anneau(0.34, 0.05), OR, [0.12, 0.58, 0], [0, -0.8, 0]),
    ],
  }),
  'organisme-vivant-artificiel': () => ({
    jouet: [
      piece(boite(0.71, 0.15, 0.55), ENCRE, [0, 0.075, 0]),
      piece(boite(0.45, 0.42, 0.42), 0x6bbf73, [0, 0.37, 0]),
      piece(boite(0.23, 0.19, 0.23), OR, [0.24, 0.63, 0.09]),
    ],
  }),
  'nouvelle-vie-microscopique': () => ({
    jouet: [piece(cylindre(0.49, 0.49, 0.12, 12), 0x4f8ef7, [0, 0.06, 0])],
    lumineux: [
      piece(boule(0.19, 1), 0x6bbf73, [-0.17, 0.28, 0.07]),
      piece(boule(0.14, 1), 0x9b6cf0, [0.19, 0.24, -0.08]),
    ],
  }),
  'nouvelle-espece-animale': () => ({
    jouet: [
      piece(boule(0.31, 1), 0x6bbf73, [0, 0.31, 0]),
      piece(boule(0.17, 1), 0x6bbf73, [0, 0.46, 0.32]),
      piece(boule(0.04, 1), ENCRE, [-0.085, 0.52, 0.45]),
      piece(boule(0.04, 1), ENCRE, [0.085, 0.52, 0.45]),
    ],
  }),
  'reconstruction-ecosystemes-disparus': () => ({
    jouet: [
      piece(cylindre(0.53, 0.55, 0.13, 10), 0x4f8ef7, [0, 0.065, 0]),
      piece(cone(0.29, 0.58, 6), 0x6bbf73, [-0.21, 0.41, -0.1]),
      piece(cone(0.2, 0.42, 6), 0x3c9856, [0.25, 0.34, 0.2]),
    ],
  }),
  'traitement-cancers-incurables': () => ({
    jouet: [
      piece(boite(0.62, 0.62, 0.22), BLANC, [0, 0.31, 0]),
      piece(boite(0.34, 0.1, 0.04), 0xef6f8e, [0, 0.31, 0.13]),
      piece(boite(0.1, 0.34, 0.04), 0xef6f8e, [0, 0.31, 0.13]),
    ],
  }),
  'vaccin-maladie-incurable': () => ({
    jouet: [
      piece(cylindre(0.24, 0.24, 0.43, 10), 0x4f8ef7, [0, 0.215, 0]),
      piece(cylindre(0.19, 0.19, 0.11, 10), OR, [0, 0.485, 0]),
      piece(boite(0.24, 0.16, 0.05), BLANC, [0, 0.25, 0.23]),
    ],
  }),
  'civilisation-humaine-ancienne': () => ({
    jouet: [
      piece(boite(0.95, 0.13, 0.75), 0xc98b4e, [0, 0.065, 0]),
      piece(boite(0.57, 0.49, 0.32), 0xe9c99c, [-0.08, 0.375, 0]),
      piece(boite(0.77, 0.12, 0.42), OR, [-0.08, 0.68, 0]),
      piece(boite(0.14, 0.32, 0.03), ENCRE, [-0.08, 0.29, 0.17]),
    ],
  }),
  'premiere-colonie-lunaire': () => ({
    jouet: [
      ...solLunaire(),
      piece(boite(0.3, 0.18, 0.18), BLANC, [0.38, 0.21, -0.12]),
      piece(cylindre(0.09, 0.09, 0.34, 8), BLANC, [-0.34, 0.21, 0.24], [0, 0.4, PI / 2]),
      piece(cylindre(0.015, 0.015, 0.45, 5), 0x8a93a6, [-0.32, 0.34, -0.26]),
      piece(cone(0.08, 0.06, 8), 0xdcdcdc, [-0.32, 0.58, -0.26], [PI, 0, 0]),
      piece(boite(0.36, 0.02, 0.18), 0x2f6fb3, [0.05, 0.28, 0.44], [-0.5, 0, 0]),
    ],
    lumineux: [piece(new THREE.SphereGeometry(0.34, 12, 6, 0, PI * 2, 0, PI / 2), 0xbfe6ff, [0, 0.12, 0])],
  }),
  'premiere-femme-sur-la-lune': () => ({
    jouet: [
      piece(cylindre(0.55, 0.6, 0.1, 10), GRIS_LUNE, [0, 0.05, 0]),
      piece(boite(0.08, 0.012, 0.16), CRATERE, [0.26, 0.106, 0.26], [0, 0.3, 0]),
      piece(boite(0.08, 0.012, 0.16), CRATERE, [0.12, 0.106, 0.44], [0, 0.3, 0]),
      piece(cylindre(0.09, 0.1, 0.4, 8), BLANC, [-0.1, 0.3, 0]),
      piece(cylindre(0.09, 0.1, 0.4, 8), BLANC, [0.1, 0.3, 0]),
      piece(cylindre(0.22, 0.25, 0.5, 10), BLANC, [0, 0.75, 0]),
      piece(boite(0.34, 0.4, 0.16), 0xdcdcdc, [0, 0.78, -0.2]),
      piece(cylindre(0.07, 0.07, 0.42, 8), BLANC, [-0.3, 0.76, 0], [0, 0, 0.35]),
      piece(cylindre(0.07, 0.07, 0.42, 8), BLANC, [0.3, 0.86, 0.04], [0, 0, -0.9]),
      piece(boule(0.24, 1), BLANC, [0, 1.2, 0]),
      // La tresse qui dépasse du casque.
      piece(boule(0.075, 0), 0x7a4b2a, [0, 1.1, -0.23]),
      piece(boule(0.065, 0), 0x7a4b2a, [0, 0.98, -0.27]),
      piece(boule(0.055, 0), 0x7a4b2a, [0, 0.87, -0.29]),
      // Drapeau neutre, sans drapeau national.
      piece(cylindre(0.015, 0.015, 1.15, 5), 0x8a93a6, [0.5, 0.62, 0.04]),
      piece(boite(0.38, 0.24, 0.02), 0x4fc3f7, [0.7, 1.07, 0.04]),
    ],
    lumineux: [piece(boule(0.17, 1), OR, [0, 1.22, 0.12], [0, 0, 0], [1, 0.8, 0.6])],
  }),
  'nouvelle-forme-energie': () => ({
    jouet: [
      piece(cylindre(0.3, 0.4, 0.15, 8), ENCRE, [0, 0.075, 0]),
      piece(cylindre(0.03, 0.03, 0.45, 6), OR, [0, 0.36, 0]),
      piece(anneau(0.42, 0.035, 6, 24), OR, [0, 0.95, 0]),
      piece(anneau(0.42, 0.035, 6, 24), OR, [0, 0.95, 0], [0, PI / 2, 0]),
    ],
    lumineux: [
      piece(boule(0.22, 1), 0x7af0ff, [0, 0.95, 0]),
      piece(boule(0.04, 0), 0xfff1a8, [0.42, 0.95, 0]),
      piece(boule(0.04, 0), 0xfff1a8, [0, 1.37, 0]),
      piece(boule(0.04, 0), 0xfff1a8, [0, 0.95, -0.42]),
    ],
  }),
  'jeux-olympiques-multicontinentaux': () => ({
    // Globe, flamme et pistes colorées : volontairement sans anneaux olympiques (marque protégée).
    jouet: [
      piece(cylindre(0.35, 0.45, 0.15, 8), 0xfff4df, [0, 0.075, 0]),
      piece(cylindre(0.08, 0.12, 0.2, 8), 0xfff4df, [0, 0.24, 0]),
      piece(boule(0.38, 1), 0x2f6fb3, [0, 0.66, 0]),
      piece(boule(0.13, 0), 0x6bbf73, [0.25, 0.8, 0.18]),
      piece(boule(0.15, 0), 0x6bbf73, [-0.22, 0.6, 0.25]),
      piece(boule(0.12, 0), 0x6bbf73, [0.05, 0.55, -0.32]),
      piece(anneau(0.48, 0.025, 4, 28), 0xef6f8e, [0, 0.66, 0], [PI / 2 + 0.35, 0, 0.2]),
      piece(anneau(0.48, 0.025, 4, 28), 0xf2c14e, [0, 0.66, 0], [PI / 2 - 0.35, 0, -0.4]),
      piece(anneau(0.48, 0.025, 4, 28), 0x6bbf73, [0, 0.66, 0], [PI / 2, 0.6, 0]),
    ],
    lumineux: [piece(cone(0.13, 0.36, 6), 0xff9f1c, [0, 1.2, 0]), piece(cone(0.07, 0.22, 6), 0xffd84d, [0, 1.17, 0])],
  }),
  'competition-sportive-lunaire': () => ({
    jouet: [
      ...solLunaire(),
      piece(cylindre(0.02, 0.02, 0.85, 5), 0x8a93a6, [0, 0.55, 0]),
      ...astronaute(0xff9f1c, 0, 1.02, 0.5),
      piece(cylindre(0.05, 0.05, 0.3, 6), 0xff9f1c, [-0.14, 0.78, 0.05], [0, 0, -0.7]),
      piece(cylindre(0.05, 0.05, 0.3, 6), 0xff9f1c, [0.12, 0.8, -0.05], [0, 0, 0.9]),
      piece(cylindre(0.04, 0.04, 0.28, 6), 0xff9f1c, [-0.17, 1.2, 0], [0, 0, 0.8]),
      piece(cylindre(0.04, 0.04, 0.28, 6), 0xff9f1c, [0.2, 1.16, 0], [0, 0, -1.2]),
      piece(boule(0.07, 0), 0xcfcfd8, [-0.3, 0.16, 0.1]),
      piece(boule(0.05, 0), 0xcfcfd8, [-0.2, 0.15, 0.26]),
      piece(boule(0.06, 0), 0xcfcfd8, [-0.38, 0.15, -0.08]),
    ],
    lumineux: [piece(boule(0.09, 1), OR, [0.15, 1.3, 0.07], [0, 0, 0], [1, 0.8, 0.6])],
  }),
  'plus-grand-concert-histoire': () => {
    const foule: Piece[] = [];
    const couleurs = [0xef6f8e, 0x4f8ef7, 0xf2c14e, 0x6bbf73, 0x9b6cf0, 0xffd8b5];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 9; c++) {
        foule.push(piece(boule(0.045, 0), couleurs[(r * 9 + c) % couleurs.length], [-0.4 + c * 0.1, 0.09 + r * 0.015, 0.22 + r * 0.1]));
      }
    }
    return {
      jouet: [
        piece(boite(1.0, 0.04, 0.42), 0x3a3f7a, [0, 0.02, 0.33]),
        piece(boite(1.0, 0.16, 0.56), 0x5b3e94, [0, 0.08, -0.15]),
        piece(boite(1.0, 0.55, 0.06), ENCRE, [0, 0.43, -0.42]),
        piece(boite(0.16, 0.32, 0.14), 0x23265e, [-0.42, 0.32, -0.28]),
        piece(boite(0.16, 0.32, 0.14), 0x23265e, [0.42, 0.32, -0.28]),
        piece(cylindre(0.05, 0.06, 0.2, 6), OR, [0, 0.26, -0.12]),
        piece(boule(0.06, 1), 0xffd8b5, [0, 0.42, -0.12]),
        ...foule,
      ],
      lumineux: [
        piece(boite(0.66, 0.26, 0.02), 0x7af0ff, [0, 0.47, -0.385]),
        piece(cone(0.05, 0.08, 6), 0xef6f8e, [-0.3, 0.74, -0.38], [PI, 0, 0]),
        piece(cone(0.05, 0.08, 6), 0xffd84d, [0, 0.74, -0.38], [PI, 0, 0]),
        piece(cone(0.05, 0.08, 6), 0x7af0ff, [0.3, 0.74, -0.38], [PI, 0, 0]),
      ],
    };
  },
  'roman-le-plus-vendu': () => ({
    jouet: [
      piece(boite(0.52, 0.12, 0.38), 0xc72530, [0, 0.06, 0]),
      piece(boite(0.48, 0.12, 0.36), 0x4f8ef7, [0.03, 0.18, 0.02], [0, 0.12, 0]),
      piece(boite(0.5, 0.12, 0.34), 0x6bbf73, [-0.02, 0.3, -0.01], [0, -0.08, 0]),
      piece(boite(0.46, 0.12, 0.34), 0xf2c14e, [0.02, 0.42, 0], [0, 0.18, 0]),
      piece(boite(0.92, 0.03, 0.4), 0xc72530, [0, 0.5, 0]),
      piece(boite(0.42, 0.05, 0.34), 0xfffaf0, [-0.21, 0.56, 0], [0, 0, 0.22]),
      piece(boite(0.42, 0.05, 0.34), 0xfffaf0, [0.21, 0.56, 0], [0, 0, -0.22]),
      piece(boite(0.03, 0.26, 0.01), OR, [0, 0.42, 0.2]),
    ],
  }),
  'nouveau-genre-litteraire': () => {
    const oiseaux: Piece[] = [];
    const teintes = [0xffffff, 0xfff4df, 0xffe2ab];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.15;
      const r = 0.22 + i * 0.03;
      oiseaux.push(
        piece(cone(0.09, 0.22, 3), teintes[i % 3], [Math.cos(a) * r, 0.42 + i * 0.16, Math.sin(a) * r], [PI / 2, -a, 0], [1, 1, 0.35]),
      );
    }
    return {
      jouet: [
        piece(cylindre(0.3, 0.38, 0.12, 8), ENCRE, [0, 0.06, 0]),
        piece(boite(0.3, 0.04, 0.22), 0xfffaf0, [-0.14, 0.17, 0], [0, 0, 0.3]),
        piece(boite(0.3, 0.04, 0.22), 0xfffaf0, [0.14, 0.17, 0], [0, 0, -0.3]),
        piece(cylindre(0.012, 0.012, 1.1, 4), 0x8a93a6, [0, 0.7, 0]),
        ...oiseaux,
      ],
      lumineux: [piece(boule(0.05, 0), 0xffd84d, [0, 1.28, 0])],
    };
  },
  'iter-etape-fusion': () => {
    // Tokamak stylisé, ouvert sur un quart pour laisser voir le plasma (sans le logo ITER).
    const bobines: Piece[] = [];
    for (let i = 0; i < 7; i++) {
      const a = PI * 0.25 + (i / 6) * PI * 1.5;
      bobines.push(piece(anneau(0.19, 0.03, 4, 10), OR, [Math.cos(a) * 0.38, 0.62, Math.sin(a) * 0.38], [0, -a, 0]));
    }
    return {
      jouet: [
        piece(boite(0.9, 0.12, 0.6), 0x8a93a6, [0, 0.06, 0]),
        ...[-0.3, 0.3].flatMap((x) => [
          piece(cylindre(0.05, 0.05, 0.36, 6), 0x8a93a6, [x, 0.3, -0.18]),
          piece(cylindre(0.05, 0.05, 0.36, 6), 0x8a93a6, [x, 0.3, 0.18]),
        ]),
        piece(anneau(0.38, 0.16, 8, 18, PI * 1.5), 0xb7c0d0, [0, 0.62, 0], [PI / 2, 0, PI * 0.25]),
        ...bobines,
      ],
      lumineux: [piece(anneau(0.38, 0.07, 6, 28), 0xff6fb5, [0, 0.62, 0], [PI / 2, 0, 0])],
    };
  },
  'memorial-civilisations-humaines': () => {
    const steles: Piece[] = [];
    const formes: ((a: number, x: number, z: number) => Piece[])[] = [
      (a, x, z) => [piece(boite(0.14, 0.5, 0.08), 0xc9b28a, [x, 0.35, z], [0, a, 0])],
      (a, x, z) => [piece(cone(0.09, 0.62, 4), OR, [x, 0.41, z], [0, a, 0])],
      (a, x, z) => [piece(cylindre(0.08, 0.08, 0.46, 6), 0x9b6cf0, [x, 0.33, z], [0, a, 0])],
      (a, x, z) => [
        piece(boite(0.18, 0.32, 0.08), 0x6bbf73, [x, 0.26, z], [0, a, 0]),
        piece(cylindre(0.09, 0.09, 0.08, 8), 0x6bbf73, [x, 0.42, z], [PI / 2, a, 0]),
      ],
      (a, x, z) => [piece(cone(0.13, 0.4, 3), 0xef6f8e, [x, 0.3, z], [0, a, 0])],
      (a, x, z) => [
        piece(boite(0.1, 0.5, 0.1), 0x4f8ef7, [x, 0.35, z], [0, a, 0]),
        piece(boite(0.16, 0.08, 0.16), 0x4f8ef7, [x, 0.64, z], [0, a, 0]),
      ],
    ];
    formes.forEach((forme, i) => {
      const a = (i / formes.length) * PI * 2;
      steles.push(...forme(-a, Math.cos(a) * 0.52, Math.sin(a) * 0.52));
    });
    return {
      jouet: [
        piece(cylindre(0.75, 0.8, 0.1, 12), 0xe9d9bd, [0, 0.05, 0]),
        piece(cylindre(0.1, 0.14, 0.12, 8), ENCRE, [0, 0.16, 0]),
        ...steles,
      ],
      lumineux: [piece(cone(0.07, 0.22, 6), 0xff9f1c, [0, 0.33, 0]), piece(cone(0.04, 0.14, 6), 0xffd84d, [0, 0.31, 0])],
    };
  },
};

/** Vrai si une sculpture existe pour ce slug. */
export const aUneSculpture = (slug: string) => slug in MODELES;

/** Crée la sculpture d'une œuvre (repli : un cube doré si le slug est inconnu). */
export function creerSculpture(slug: string, mats: Materiaux): THREE.Group {
  const modele = (MODELES[slug] ?? (() => ({ jouet: [piece(boite(0.5, 0.5, 0.5), OR, [0, 0.25, 0])] })))();
  const groupe = new THREE.Group();
  groupe.name = `oeuvre-${slug}`;
  groupe.add(new THREE.Mesh(fusionner(modele.jouet), mats.jouet));
  if (modele.lumineux?.length) groupe.add(new THREE.Mesh(fusionner(modele.lumineux), mats.lumineux));
  return groupe;
}
