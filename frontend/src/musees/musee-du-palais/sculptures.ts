import * as THREE from 'three';
import { type Piece, anneau, boite, boule, cone, cylindre, piece } from '../interieur/modeles/fusion';
import type { RegistreSculptures } from '../interieur/modeles/sculptures';

/**
 * Les œuvres du Palais en sculptures-jouets, inventées et générées dans le code.
 * Aucune marque, aucun logo : des formes simples et des couleurs franches (au plus deux maillages chacune).
 */

const ENCRE = 0x23265e;
const CREME = 0xfff8e7;
const SOLEIL = 0xffd84d;
const ROUGE = 0xc72530;
const OR = 0xf6ae30;
const VITRE = 0x65b7dc;
const JADE = 0x3fa37a;
const VERT = 0x8cc46b;
const BLANC = 0xf7f7f7;
const GRIS = 0xb9c0d0;
const ROSE = 0xff7aa8;
const CUIVRE = 0xc8794a;
const BOIS = 0x8a5a3b;
const PEAU = 0xffd7b0;
const PI = Math.PI;

/** Petit socle rond commun, posé sur le socle du musée. */
const MARBRE_CLAIR = 0xfff0d7;
const base = (couleur = MARBRE_CLAIR, rayon = 0.55): Piece => piece(cylindre(rayon, rayon + 0.05, 0.1, 12), couleur, [0, 0.05, 0]);

/** Pales d'éolienne autour de (x, y, z), dans le plan vertical. */
const helice = (x: number, y: number, z: number, longueur: number): Piece[] =>
  [0, 1, 2].map((i) => {
    const a = (i * 2 * PI) / 3;
    return piece(boite(0.04, longueur, 0.02), BLANC, [x + Math.sin(a) * (longueur / 2), y + Math.cos(a) * (longueur / 2), z], [0, 0, -a]);
  });

export const SCULPTURES_PALAIS: RegistreSculptures = {
  // Fenêtre à croisillons rouges dont les carreaux brillent, et un petit soleil.
  'fenetre-solaire': () => ({
    jouet: [
      base(),
      piece(boite(1, 0.08, 0.12), ROUGE, [0, 0.14, 0]),
      piece(boite(1, 0.08, 0.12), ROUGE, [0, 1.14, 0]),
      piece(boite(0.08, 1, 0.12), ROUGE, [-0.46, 0.64, 0]),
      piece(boite(0.08, 1, 0.12), ROUGE, [0.46, 0.64, 0]),
      piece(boite(0.04, 0.92, 0.08), OR, [0, 0.64, 0]),
      piece(boite(0.84, 0.04, 0.08), OR, [0, 0.64, 0]),
      piece(boite(1.12, 0.1, 0.3), OR, [0, 1.22, 0]),
    ],
    lumineux: [
      ...[-0.21, 0.21].flatMap((x) => [0.41, 0.87].map((y, i) => piece(boite(0.38, 0.42, 0.03), i ? VITRE : SOLEIL, [x, y, 0]))),
      piece(boule(0.1, 1), SOLEIL, [0.55, 1.1, 0.25]),
    ],
  }),
  // Petite fontaine de cuivre : des gouttes tombent dans un bol, à côté d'une gourde.
  'fabrique-locale-eau-potable': () => ({
    jouet: [
      base(),
      piece(cylindre(0.3, 0.34, 0.5, 10), CUIVRE, [0, 0.35, 0]),
      piece(cylindre(0.07, 0.07, 0.45, 8), CUIVRE, [0, 0.82, 0]),
      piece(boite(0.4, 0.07, 0.08), CUIVRE, [0.17, 1.02, 0]),
      piece(cylindre(0.22, 0.11, 0.14, 12), BLANC, [0.34, 0.52, 0.34]),
      piece(cylindre(0.08, 0.08, 0.3, 8), JADE, [-0.38, 0.25, 0.28]),
      piece(cylindre(0.03, 0.03, 0.06, 6), ENCRE, [-0.38, 0.43, 0.28]),
    ],
    lumineux: [
      piece(cylindre(0.19, 0.1, 0.05, 12), VITRE, [0.34, 0.56, 0.34]),
      ...[0.9, 0.78, 0.66].map((y, i) => piece(boule(0.035, 0), VITRE, [0.34, y, 0.04 + i * 0.1])),
    ],
  }),
  // Petit robot rond : un plumeau dans une main, une tasse de thé dans l'autre.
  'assistant-robotique-domestique': () => ({
    jouet: [
      base(),
      piece(cylindre(0.18, 0.22, 0.1, 12), GRIS, [0, 0.15, 0]),
      piece(boule(0.3, 1), BLANC, [0, 0.5, 0], [0, 0, 0], [1, 0.9, 1]),
      piece(boule(0.22, 1), BLANC, [0, 0.94, 0]),
      piece(boite(0.3, 0.1, 0.04), ENCRE, [0, 0.96, 0.2]),
      piece(cylindre(0.02, 0.02, 0.16, 6), GRIS, [0, 1.21, 0]),
      piece(boule(0.05, 0), ROUGE, [0, 1.31, 0]),
      piece(cylindre(0.04, 0.04, 0.34, 6), GRIS, [-0.36, 0.5, 0], [0, 0, 0.3]),
      piece(cylindre(0.015, 0.015, 0.3, 5), BOIS, [-0.42, 0.3, 0.12], [0.6, 0, 0]),
      piece(cone(0.1, 0.22, 7), SOLEIL, [-0.42, 0.18, 0.25], [0.6, 0, 0]),
      piece(cylindre(0.04, 0.04, 0.3, 6), GRIS, [0.42, 0.58, 0.05], [0, 0, PI / 2]),
      piece(cylindre(0.07, 0.06, 0.09, 10), BLANC, [0.6, 0.63, 0.05]),
    ],
    lumineux: [piece(boule(0.035, 0), VITRE, [-0.07, 0.96, 0.23]), piece(boule(0.035, 0), VITRE, [0.07, 0.96, 0.23])],
  }),
  // Colline miniature avec éolienne et panneaux, et un disque en cinq parts dont quatre brillent.
  'renouvelables-80-electricite-mondiale': () => ({
    jouet: [
      piece(boule(0.55, 1), JADE, [0, 0.25, 0], [0, 0, 0], [1, 0.45, 0.9]),
      ...[-0.25, 0.05].map((x) => piece(boite(0.22, 0.02, 0.15), ENCRE, [x, 0.46, 0.25], [-0.5, 0, 0])),
      piece(cylindre(0.02, 0.03, 0.55, 6), BLANC, [0.3, 0.78, -0.1]),
      ...helice(0.3, 1.05, -0.07, 0.26),
      piece(cylindre(0.02, 0.02, 0.5, 6), GRIS, [-0.3, 0.7, -0.1]),
    ],
    lumineux: [0, 1, 2, 3, 4].map((i) => {
      const part = (2 * PI) / 5;
      const g = new THREE.CircleGeometry(0.26, 6, i * part + 0.04, part - 0.08);
      return piece(g, i < 4 ? SOLEIL : GRIS, [-0.3, 1.0, -0.08]);
    }),
  }),
  // Buse d'imprimante qui dépose couche par couche un cœur jouet, rose et lisse.
  'greffe-organe-imprime-3d': () => {
    const forme = new THREE.Shape();
    forme.moveTo(0, -0.2);
    forme.bezierCurveTo(-0.32, 0.02, -0.18, 0.24, 0, 0.1);
    forme.bezierCurveTo(0.18, 0.24, 0.32, 0.02, 0, -0.2);
    const coeur = new THREE.ExtrudeGeometry(forme, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 6 });
    return {
      jouet: [
        piece(boite(0.9, 0.08, 0.7), GRIS, [0, 0.04, 0]),
        piece(boite(0.06, 1, 0.06), GRIS, [-0.42, 0.5, 0]),
        piece(boite(0.06, 1, 0.06), GRIS, [0.42, 0.5, 0]),
        piece(boite(0.9, 0.06, 0.08), GRIS, [0, 1, 0]),
        piece(cylindre(0.3, 0.3, 0.03, 16), BLANC, [0, 0.095, 0]),
        piece(boite(0.14, 0.12, 0.14), ENCRE, [0.05, 0.8, 0]),
        piece(cone(0.05, 0.1, 6), OR, [0.05, 0.69, 0], [PI, 0, 0]),
        piece(coeur, ROSE, [0, 0.34, -0.08]),
      ],
    };
  },
  // Planète en cubes (voxels) parsemée de minuscules avatars.
  'monde-virtuel-millions-joueurs': () => {
    const cubes: Piece[] = [base(OR, 0.3)];
    const couleurs = [JADE, VITRE, VERT, SOLEIL];
    for (let x = -3; x <= 3; x++)
      for (let y = -3; y <= 3; y++)
        for (let z = -3; z <= 3; z++) {
          const d = Math.hypot(x, y, z);
          if (d > 3.3 || d < 2.4) continue;
          cubes.push(piece(boite(0.11, 0.11, 0.11), couleurs[(x * 7 + y * 3 + z * 5 + 99) % 4], [x * 0.11, 0.62 + y * 0.11, z * 0.11]));
        }
    const avatars = Array.from({ length: 12 }, (_, i) => {
      const v = new THREE.Vector3(Math.sin(i * 2.4) * Math.cos(i), Math.cos(i * 1.7), Math.sin(i) * 0.9).normalize();
      return piece(boule(0.03, 0), ROUGE, [v.x * 0.39, 0.62 + v.y * 0.39, v.z * 0.39]);
    });
    return { jouet: [...cubes, piece(cylindre(0.08, 0.2, 0.2, 8), OR, [0, 0.15, 0])], lumineux: avatars };
  },
  // Boule de verre où un petit arbre vit ses saisons tout seul.
  'jeu-univers-evolutif-autonome': () => ({
    jouet: [
      piece(cylindre(0.36, 0.4, 0.14, 12), BOIS, [0, 0.07, 0]),
      piece(cylindre(0.32, 0.32, 0.04, 12), VERT, [0, 0.16, 0]),
      piece(cylindre(0.04, 0.05, 0.3, 6), BOIS, [0, 0.32, 0]),
      piece(boule(0.16, 0), VERT, [-0.05, 0.55, 0]),
      piece(boule(0.12, 0), OR, [0.1, 0.6, 0.05]),
      piece(boule(0.06, 0), BLANC, [0.02, 0.7, -0.06]),
    ],
    lumineux: [piece(anneau(0.42, 0.02, 4, 24), VITRE, [0, 0.48, 0], [PI / 2, 0, 0]), piece(anneau(0.42, 0.02, 4, 24), VITRE, [0, 0.48, 0])],
  }),
  // Gong rond suspendu : des ondes font vibrer un petit personnage.
  'musique-vibrations-emotions': () => ({
    jouet: [
      base(),
      piece(boite(0.08, 1.2, 0.08), ROUGE, [-0.5, 0.7, 0]),
      piece(boite(0.08, 1.2, 0.08), ROUGE, [0.5, 0.7, 0]),
      piece(boite(1.2, 0.08, 0.1), ROUGE, [0, 1.3, 0]),
      piece(boite(1.3, 0.05, 0.16), OR, [0, 1.36, 0]),
      piece(cylindre(0.34, 0.34, 0.05, 18), OR, [0, 0.82, 0], [PI / 2, 0, 0]),
      piece(cylindre(0.06, 0.08, 0.2, 8), VITRE, [0.35, 0.2, 0.42]),
      piece(boule(0.07, 1), PEAU, [0.35, 0.36, 0.42]),
    ],
    lumineux: [
      piece(cylindre(0.12, 0.12, 0.06, 12), SOLEIL, [0, 0.82, 0], [PI / 2, 0, 0]),
      ...[0.42, 0.5].map((r) => piece(anneau(r, 0.015, 3, 24), SOLEIL, [0, 0.82, 0.06])),
    ],
  }),
  // Album de BD ouvert : des bulles s'en envolent, entouré de crayons de couleur.
  'bd-enrichie-par-les-lecteurs': () => ({
    jouet: [
      piece(cylindre(0.2, 0.24, 0.34, 8), OR, [0, 0.17, 0]),
      piece(boite(0.88, 0.03, 0.6), ROUGE, [0, 0.36, 0]),
      piece(boite(0.42, 0.04, 0.56), CREME, [-0.22, 0.42, 0], [0, 0, 0.18]),
      piece(boite(0.42, 0.04, 0.56), CREME, [0.22, 0.42, 0], [0, 0, -0.18]),
      piece(boite(0.16, 0.012, 0.16), VITRE, [-0.3, 0.47, -0.12], [0, 0, 0.18]),
      piece(boite(0.16, 0.012, 0.16), SOLEIL, [0.3, 0.47, 0.12], [0, 0, -0.18]),
      ...[ROUGE, JADE, VITRE, SOLEIL].map((c, i) =>
        piece(cylindre(0.02, 0.02, 0.32, 6), c, [-0.32 + i * 0.2, 0.09, 0.45], [0, 0, PI / 2 + 0.3 * (i - 1.5)]),
      ),
    ],
    lumineux: [
      [-0.25, 0.72],
      [0.1, 0.92],
      [0.32, 1.12],
    ].flatMap(([x, y]) => [
      piece(boule(0.1, 1), BLANC, [x, y, 0], [0, 0, 0], [1.4, 1, 0.4]),
      piece(cone(0.03, 0.08, 4), BLANC, [x - 0.06, y - 0.09, 0], [0, 0, -0.5]),
    ]),
  }),
  // Tour fine aux étages de potagers, panneaux solaires sur les façades, éolienne au sommet.
  'gratte-ciel-autonome-energie-alimentation': () => {
    const etages: Piece[] = [piece(boite(0.7, 0.08, 0.7), OR, [0, 0.04, 0])];
    for (let i = 0; i < 4; i++) {
      const y = 0.08 + i * 0.2;
      const l = 0.5 - i * 0.05;
      etages.push(
        piece(boite(l, 0.16, l), i % 2 ? VITRE : CREME, [0, y + 0.08, 0]),
        piece(boite(l + 0.08, 0.04, l + 0.08), JADE, [0, y + 0.18, 0]),
        piece(boule(0.045, 0), VERT, [l / 2, y + 0.22, l / 3]),
        piece(boule(0.045, 0), VERT, [-l / 3, y + 0.22, -l / 2]),
        piece(boite(l * 0.6, 0.09, 0.01), ENCRE, [0, y + 0.09, l / 2 + 0.006]),
      );
    }
    etages.push(piece(cylindre(0.02, 0.03, 0.22, 6), BLANC, [0, 0.99, 0]), ...helice(0, 1.1, 0.04, 0.2));
    return { jouet: etages };
  },
};
