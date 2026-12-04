import { type Piece, anneau, boite, boule, cone, cylindre, piece } from '../interieur/modeles/fusion';
import type { RegistreSculptures } from '../interieur/modeles/sculptures';

const ENCRE = 0x23265e;
const OR = 0xf6ae30;
const PI = Math.PI;

export const SCULPTURES_MASP: RegistreSculptures = {
  'nouveau-genre-musical-mondial': () => ({
    jouet: [piece(cylindre(0.35, 0.45, 0.15, 8), ENCRE, [0, 0.08, 0]), piece(boite(0.12, 0.8, 0.12), 0xef6f8e, [0, 0.55, 0]), piece(boite(0.5, 0.1, 0.1), 0x4f8ef7, [0, 0.9, 0])],
    lumineux: [piece(anneau(0.48, 0.035), 0xf2c14e, [0, 0.65, 0], [PI / 2, 0, 0])],
  }),
  'concert-holographique-interactif': () => ({
    jouet: [piece(boite(0.9, 0.12, 0.65), ENCRE, [0, 0.06, 0]), piece(boite(0.72, 0.25, 0.12), 0xc72530, [0, 0.23, -0.22]), ...[-0.22, 0.22].map((x) => piece(boule(0.12, 0), 0x65b7dc, [x, 0.55, 0]))],
    lumineux: [piece(anneau(0.38, 0.025), 0x65b7dc, [0, 0.7, 0], [PI / 2, 0, 0]), piece(boule(0.07, 0), 0xffd84d, [0, 0.9, 0])],
  }),
  'serie-creee-par-ia': () => ({
    jouet: [piece(boite(0.82, 0.55, 0.12), ENCRE, [0, 0.55, 0]), piece(boite(0.64, 0.38, 0.025), 0x9b6cf0, [0, 0.58, 0.08]), piece(cylindre(0.12, 0.16, 0.12, 8), OR, [0, 0.16, 0])],
    lumineux: [piece(boule(0.07, 0), 0x7af0ff, [-0.38, 0.85, 0]), piece(boule(0.07, 0), 0xff9f1c, [0.38, 0.85, 0])],
  }),
  'sculpture-visible-depuis-espace': () => ({
    jouet: [piece(boule(0.48, 1), 0x4f8ef7, [0, 0.5, 0]), piece(cone(0.18, 0.8, 5), 0xef6f8e, [0, 1.08, 0]), piece(boite(0.52, 0.05, 0.08), 0x6bbf73, [0, 0.45, 0])],
    lumineux: [piece(anneau(0.72, 0.04, 6, 24), OR, [0, 0.65, 0], [PI / 2, 0, 0])],
  }),
  'organismes-materiaux-resistants': () => ({
    jouet: [piece(cylindre(0.38, 0.45, 0.12, 8), 0x6bbf73, [0, 0.06, 0]), piece(boule(0.2, 1), 0x8fd18f, [-0.24, 0.38, 0]), piece(boule(0.2, 1), 0x6bbf73, [0.24, 0.38, 0]), piece(boite(0.55, 0.12, 0.12), 0xc98b4e, [0, 0.72, 0])],
    lumineux: [piece(boule(0.08, 0), 0xf2c14e, [0, 0.95, 0])],
  }),
  'instrument-sons-planetes': () => ({
    jouet: [piece(cylindre(0.32, 0.42, 0.12, 8), ENCRE, [0, 0.06, 0]), piece(boite(0.1, 0.65, 0.1), 0xf2c14e, [0, 0.48, 0]), ...[-0.28, 0.28].map((x) => piece(boule(0.14, 0), 0x4f8ef7, [x, 0.83, 0]))],
    lumineux: [piece(anneau(0.49, 0.03), 0x9b6cf0, [0, 0.48, 0], [PI / 2, 0, 0])],
  }),
  'orchestre-instruments-nouveaux': () => ({
    jouet: [piece(cylindre(0.42, 0.48, 0.14, 8), ENCRE, [0, 0.07, 0]), ...[-0.3, -0.1, 0.1, 0.3].map((x, i) => piece(boule(0.13, 0), [0xef6f8e, 0x4f8ef7, 0xf2c14e, 0x6bbf73][i], [x, 0.43, 0])), ...[-0.24, 0, 0.24].map((x) => piece(cone(0.1, 0.35, 5), OR, [x, 0.77, 0]))],
    lumineux: [piece(anneau(0.49, 0.025), 0x7af0ff, [0, 0.8, 0], [PI / 2, 0, 0])],
  }),
  'roman-chapitres-par-generation': () => ({
    jouet: [piece(boite(0.72, 0.12, 0.52), 0xc72530, [0, 0.07, 0]), piece(boite(0.34, 0.06, 0.48), 0xfff4df, [-0.18, 0.16, 0], [0, 0, -0.16]), piece(boite(0.34, 0.06, 0.48), 0xfff4df, [0.18, 0.16, 0], [0, 0, 0.16]), ...[-0.16, 0, 0.16].map((x, i) => piece(boite(0.08, 0.025, 0.36), [0x4f8ef7, 0x6bbf73, 0xf2c14e][i], [x, 0.21, 0]))],
  }),
  'fresque-histoire-humanite': () => ({
    jouet: [piece(boite(0.92, 0.14, 0.24), ENCRE, [0, 0.07, 0]), ...[-0.32, 0, 0.32].map((x, i) => piece(boite(0.25, 0.52, 0.12), [0xc98b4e, 0x4f8ef7, 0x6bbf73][i], [x, 0.39, 0])), ...[-0.32, 0, 0.32].map((x) => piece(boule(0.09, 0), OR, [x, 0.77, 0]))],
    lumineux: [piece(anneau(0.55, 0.025), 0xef6f8e, [0, 0.55, 0], [0, 0, PI / 2])],
  }),
  'oeuvre-emotions-humaines': () => ({
    jouet: [piece(cylindre(0.45, 0.5, 0.12, 8), ENCRE, [0, 0.06, 0]), ...[0xef6f8e, 0x4f8ef7, 0xf2c14e, 0x6bbf73, 0x9b6cf0].map((couleur, i) => piece(boule(0.16, 0), couleur, [Math.cos(i * 1.26) * 0.28, 0.45 + (i % 2) * 0.22, Math.sin(i * 1.26) * 0.28]))],
    lumineux: [piece(boule(0.09, 0), 0xfff1a8, [0, 0.9, 0])],
  }),
};
