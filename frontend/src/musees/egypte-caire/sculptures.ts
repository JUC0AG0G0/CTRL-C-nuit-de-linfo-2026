import { anneau, boite, boule, cone, cylindre, piece } from '../interieur/modeles/fusion';
import type { RegistreSculptures } from '../interieur/modeles/sculptures';

/** Les œuvres du Musée égyptien du Caire en sculptures-jouets, inventées et générées dans le code. */

const BLANC = 0xf7f7f7;
const OR = 0xf6ae30;
const ENCRE = 0x2b2d6e;

/** Sculptures-jouets des œuvres du Caire, indexées par slug. */
export const SCULPTURES_CAIRE: RegistreSculptures = {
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
};
