import type { Piece } from '../interieur/modeles/fusion';
import { anneau, boite, boule, cone, cylindre, piece } from '../interieur/modeles/fusion';
import type { RegistreSculptures } from '../interieur/modeles/sculptures';

/**
 * Les œuvres du Met en sculptures-jouets, inventées et générées dans le code.
 * Aucune marque, aucun logo, aucun emblème : seulement des formes simples et des couleurs franches.
 * Même budget pour toutes : un socle, une vingtaine de formes, au plus deux maillages.
 */

const ENCRE = 0x23265e;
const CREME = 0xfff4df;
const OR = 0xf6ae30;
const VIOLET = 0x9b6cf0;
const CYAN = 0x7af0ff;
const ROSE = 0xef6f8e;
const VERT = 0x6bbf73;
const BLEU = 0x4f8ef7;
const JAUNE = 0xffd84d;
const PEAU = 0xffd8b5;
const PI = Math.PI;
const COULEURS = [ROSE, BLEU, JAUNE, VERT, VIOLET, 0xff9f1c];

/** Petit socle rond commun, posé sur le socle du musée. */
const base = (couleur = CREME, rayon = 0.55): Piece => piece(cylindre(rayon, rayon + 0.05, 0.1, 12), couleur, [0, 0.05, 0]);

/** Points régulièrement répartis sur un cercle horizontal. */
const cercle = (n: number, rayon: number, y: number, decalage = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = decalage + (i / n) * PI * 2;
    return { a, x: Math.cos(a) * rayon, y, z: Math.sin(a) * rayon };
  });

function iaFilm() {
  // Une ampoule-idée d'où sort une pellicule en spirale jusqu'à un petit projecteur à bobines.
  const pellicule: Piece[] = [];
  const cases: Piece[] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = t * PI * 3;
    const x = -0.3 + t * 0.55 + Math.cos(a) * 0.12;
    const z = Math.sin(a) * 0.12;
    const y = 0.72 - t * 0.38;
    const forme = piece(boite(0.09, 0.07, 0.02), ENCRE, [x, y, z], [0, -a, 0]);
    pellicule.push(forme);
    if (i % 3 === 1) cases.push(piece(boite(0.06, 0.045, 0.025), COULEURS[i % COULEURS.length], [x, y, z], [0, -a, 0]));
  }
  return {
    jouet: [
      base(),
      piece(cylindre(0.08, 0.06, 0.12, 8), 0x8a93a6, [-0.3, 0.8, 0]),
      ...pellicule,
      piece(boite(0.32, 0.2, 0.22), ENCRE, [0.32, 0.2, 0]),
      piece(cylindre(0.06, 0.07, 0.12, 8), 0x8a93a6, [0.53, 0.2, 0], [0, 0, PI / 2]),
      piece(anneau(0.09, 0.025, 4, 12), VIOLET, [0.24, 0.4, 0]),
      piece(anneau(0.09, 0.025, 4, 12), VIOLET, [0.42, 0.4, 0]),
    ],
    lumineux: [piece(boule(0.2, 1), JAUNE, [-0.3, 1.0, 0]), piece(cone(0.05, 0.12, 6), 0xfff6d0, [0.62, 0.2, 0], [0, 0, -PI / 2]), ...cases],
  };
}

function supraconducteur() {
  // Un palet sombre en lévitation au-dessus d'un disque givré, petite brume bleue et lignes de champ.
  const lignes = [0, PI / 3, (2 * PI) / 3].map((a) => piece(anneau(0.34, 0.012, 4, 18, PI), CYAN, [0, 0.32, 0], [0, a, 0]));
  return {
    jouet: [
      base(ENCRE),
      piece(cylindre(0.42, 0.46, 0.14, 14), 0xd8f1ff, [0, 0.17, 0]),
      piece(anneau(0.42, 0.03, 4, 20), 0xffffff, [0, 0.24, 0], [PI / 2, 0, 0]),
      piece(cylindre(0.22, 0.22, 0.08, 12), ENCRE, [0, 0.58, 0]),
      piece(anneau(0.22, 0.02, 4, 16), VIOLET, [0, 0.58, 0], [PI / 2, 0, 0]),
    ],
    lumineux: [piece(boule(0.32, 1), 0xbfe6ff, [0, 0.27, 0], [0, 0, 0], [1, 0.18, 1]), ...lignes],
  };
}

function greffeVisage() {
  // Un visage souriant en pièces de puzzle, tenu par deux mains de soignant, avec un petit cœur.
  const quarts = [
    [-0.115, 0.82, 0xffe2c4],
    [0.115, 0.82, 0xffd8b5],
    [-0.115, 0.59, 0xffd8b5],
    [0.115, 0.59, 0xffe2c4],
  ] as const;
  const main = (sens: 1 | -1): Piece[] => [
    piece(boite(0.24, 0.08, 0.2), 0x4fc3f7, [sens * 0.22, 0.4, 0], [0, 0, sens * 0.5]),
    piece(cylindre(0.04, 0.04, 0.2, 6), 0x4fc3f7, [sens * 0.33, 0.52, 0.05], [0, 0, sens * -0.3]),
    piece(cylindre(0.06, 0.07, 0.28, 6), 0x4fc3f7, [sens * 0.36, 0.22, 0], [0, 0, sens * 0.3]),
  ];
  return {
    jouet: [
      base(),
      ...main(1),
      ...main(-1),
      ...quarts.map(([x, y, c]) => piece(boite(0.22, 0.22, 0.08), c, [x, y, 0.02])),
      piece(boule(0.04, 0), 0xffe2c4, [0, 0.82, 0.03]),
      piece(boule(0.04, 0), 0xffd8b5, [0.115, 0.7, 0.03]),
      piece(boule(0.035, 0), ENCRE, [-0.09, 0.8, 0.07]),
      piece(boule(0.035, 0), ENCRE, [0.09, 0.8, 0.07]),
      piece(anneau(0.09, 0.015, 4, 10, PI), ENCRE, [0, 0.66, 0.07], [0, 0, PI]),
    ],
    lumineux: [
      piece(boule(0.06, 1), ROSE, [0.3, 0.98, 0.1]),
      piece(boule(0.06, 1), ROSE, [0.38, 0.98, 0.1]),
      piece(cone(0.085, 0.12, 4), ROSE, [0.34, 0.91, 0.1], [PI, PI / 4, 0]),
    ],
  };
}

function traducteurSymptomes() {
  // Deux bulles de dialogue reliées par un pont ; un stéthoscope dessine l'arche ; des pictogrammes passent.
  const bulle = (x: number, couleur: number): Piece[] => [
    piece(boule(0.2, 1), couleur, [x, 0.55, 0], [0, 0, 0], [1, 0.8, 0.45]),
    piece(cone(0.06, 0.14, 4), couleur, [x * 0.8, 0.36, 0], [0, 0, x > 0 ? -0.4 : 0.4]),
  ];
  return {
    jouet: [
      base(),
      piece(cylindre(0.03, 0.03, 0.3, 6), CREME, [-0.36, 0.2, 0]),
      piece(cylindre(0.03, 0.03, 0.3, 6), CREME, [0.36, 0.2, 0]),
      ...bulle(-0.36, 0xffffff),
      ...bulle(0.36, 0xd8f1ff),
      piece(boite(0.5, 0.04, 0.14), CREME, [0, 0.6, 0]),
      piece(anneau(0.36, 0.025, 4, 18, PI), ENCRE, [0, 0.62, 0]),
      piece(cylindre(0.06, 0.06, 0.04, 10), 0x8a93a6, [0.36, 0.84, 0.1], [PI / 2, 0, 0]),
    ],
    lumineux: [
      // Thermomètre, cœur et éclair de douleur sur l'arche.
      piece(cylindre(0.015, 0.015, 0.16, 5), 0xff5a5f, [-0.22, 0.98, 0]),
      piece(boule(0.03, 0), 0xff5a5f, [-0.22, 0.9, 0]),
      piece(boule(0.035, 0), ROSE, [-0.02, 1.02, 0]),
      piece(boule(0.035, 0), ROSE, [0.03, 1.02, 0]),
      piece(cone(0.05, 0.07, 4), ROSE, [0.005, 0.98, 0], [PI, PI / 4, 0]),
      piece(boite(0.04, 0.1, 0.02), JAUNE, [0.2, 1.0, 0], [0, 0, 0.5]),
      piece(boite(0.04, 0.1, 0.02), JAUNE, [0.23, 0.92, 0], [0, 0, -0.5]),
    ],
  };
}

function quadrupleSalto() {
  // Une gymnaste en boule au sommet d'un ruban à quatre boucles, au-dessus d'un tapis bleu.
  const boucles = [0, 1, 2, 3].map((i) => piece(anneau(0.12, 0.022, 4, 14), ROSE, [-0.34 + i * 0.2, 0.32 + i * 0.16, 0]));
  return {
    jouet: [
      piece(boite(1.0, 0.08, 0.6), BLEU, [0, 0.04, 0]),
      piece(boite(0.9, 0.01, 0.5), 0x2f6fb3, [0, 0.085, 0]),
      piece(cylindre(0.015, 0.015, 0.2, 4), CREME, [-0.34, 0.15, 0]),
      piece(boule(0.13, 1), VIOLET, [0.38, 1.02, 0]),
      piece(boule(0.075, 1), PEAU, [0.47, 1.1, 0.04]),
      piece(boule(0.04, 0), 0x7a4b2a, [0.52, 1.15, 0.02]),
    ],
    lumineux: [...boucles, piece(cone(0.05, 0.1, 5), JAUNE, [0.25, 1.15, 0], [0, 0, 0.6])],
  };
}

function esport() {
  // Une manette géante aux formes inventées, au centre d'une petite arène, anneau d'écrans et tribunes.
  const tetes = [...cercle(14, 0.5, 0.17), ...cercle(14, 0.58, 0.25, 0.22)].map((p, i) =>
    piece(boule(0.04, 0), COULEURS[i % COULEURS.length], [p.x, p.y, p.z]),
  );
  const ecrans = cercle(6, 0.42, 0.78).map((p) => piece(boite(0.16, 0.1, 0.015), CYAN, [p.x, p.y, p.z], [0, PI / 2 - p.a, 0]));
  const lobes = cercle(3, 0.14, 0.42, PI / 2).map((p) => piece(boule(0.1, 1), VIOLET, [p.x, p.y, p.z * 0.6]));
  return {
    jouet: [
      piece(cylindre(0.62, 0.66, 0.12, 16), ENCRE, [0, 0.06, 0]),
      piece(cylindre(0.38, 0.38, 0.04, 16), 0x3a3f7a, [0, 0.14, 0]),
      piece(cylindre(0.08, 0.1, 0.2, 8), 0x3a3f7a, [0, 0.26, 0]),
      piece(cylindre(0.13, 0.13, 0.08, 6), 0x5b3e94, [0, 0.42, 0]),
      ...lobes,
      ...tetes,
    ],
    lumineux: [
      ...ecrans,
      piece(boule(0.035, 0), JAUNE, [0, 0.48, 0.08]),
      piece(boule(0.03, 0), ROSE, [-0.06, 0.47, 0.06]),
      piece(boule(0.03, 0), VERT, [0.06, 0.47, 0.06]),
    ],
  };
}

function concertVirtuel() {
  // Un globe surmonté d'une scène holographique ; une nuée de petits écrans-avatars flotte autour.
  const avatars = [...cercle(8, 0.55, 0.6), ...cercle(6, 0.48, 0.95, 0.4)].map((p, i) =>
    piece(boite(0.08, 0.06, 0.01), COULEURS[i % COULEURS.length], [p.x, p.y, p.z], [0, PI / 2 - p.a, 0]),
  );
  return {
    jouet: [
      base(ENCRE, 0.35),
      piece(boule(0.3, 1), 0x2f6fb3, [0, 0.42, 0]),
      piece(boule(0.1, 0), VERT, [0.16, 0.52, 0.18]),
      piece(boule(0.12, 0), VERT, [-0.18, 0.38, 0.16]),
      piece(boule(0.09, 0), VERT, [0.05, 0.3, -0.24]),
      piece(cylindre(0.2, 0.2, 0.04, 12), CREME, [0, 0.74, 0]),
      piece(boule(0.04, 0), PEAU, [0, 0.9, 0]),
      piece(cylindre(0.035, 0.045, 0.12, 6), VIOLET, [0, 0.81, 0]),
    ],
    lumineux: [
      piece(anneau(0.18, 0.01, 4, 16), CYAN, [0, 0.86, 0], [PI / 2, 0, 0]),
      piece(anneau(0.14, 0.01, 4, 16), CYAN, [0, 0.98, 0], [PI / 2, 0, 0]),
      piece(anneau(0.1, 0.01, 4, 16), CYAN, [0, 1.08, 0], [PI / 2, 0, 0]),
      ...avatars,
    ],
  };
}

function morceauDixMilliards() {
  // Une grosse note dorée plantée dans un vinyle, avec des ondes concentriques.
  return {
    jouet: [
      base(),
      piece(cylindre(0.46, 0.46, 0.04, 20), ENCRE, [0, 0.14, 0]),
      piece(cylindre(0.12, 0.12, 0.045, 12), ROSE, [0, 0.145, 0]),
      piece(boule(0.13, 1), OR, [-0.06, 0.3, 0], [0, 0, 0.4], [1.25, 0.85, 0.8]),
      piece(cylindre(0.025, 0.025, 0.62, 6), OR, [0.08, 0.6, 0]),
      piece(boite(0.2, 0.08, 0.04), OR, [0.17, 0.85, 0], [0, 0, -0.5]),
    ],
    lumineux: [0.52, 0.6, 0.68].map((r) => piece(anneau(r, 0.012, 4, 24), JAUNE, [0, 0.14, 0], [PI / 2, 0, 0])),
  };
}

function serieEspace() {
  // Une caméra de tournage et un clap en apesanteur près d'un hublot de capsule, la Terre en petit derrière.
  return {
    jouet: [
      base(0x8a93a6),
      piece(boite(0.9, 0.9, 0.08), 0xdcdcdc, [0, 0.62, -0.32]),
      piece(anneau(0.3, 0.05, 6, 18), 0x8a93a6, [0, 0.66, -0.27]),
      piece(cylindre(0.27, 0.27, 0.02, 16), 0x161a4d, [0, 0.66, -0.28], [PI / 2, 0, 0]),
      piece(boite(0.26, 0.16, 0.14), ENCRE, [-0.16, 0.5, 0.15], [0.2, 0.3, 0.15]),
      piece(cylindre(0.06, 0.06, 0.12, 8), ENCRE, [-0.02, 0.52, 0.22], [0.2, 0.3, PI / 2 + 0.15]),
      piece(cylindre(0.07, 0.07, 0.03, 10), VIOLET, [-0.22, 0.64, 0.13], [PI / 2, 0, 0.3]),
      piece(cylindre(0.07, 0.07, 0.03, 10), VIOLET, [-0.08, 0.66, 0.17], [PI / 2, 0, 0.3]),
      piece(boite(0.22, 0.15, 0.02), 0xffffff, [0.26, 0.82, 0.16], [0.1, -0.3, -0.25]),
      piece(boite(0.22, 0.04, 0.025), ENCRE, [0.25, 0.92, 0.16], [0.1, -0.3, -0.05]),
    ],
    lumineux: [
      piece(boule(0.1, 1), BLEU, [0.08, 0.7, -0.27]),
      piece(boule(0.045, 0), VERT, [0.12, 0.73, -0.2]),
      piece(boule(0.012, 0), 0xffffff, [-0.12, 0.84, -0.27]),
      piece(boule(0.012, 0), 0xffffff, [-0.16, 0.56, -0.27]),
    ],
  };
}

function bibliotheque() {
  // Un arbre dont les feuilles sont des livres ouverts et les racines des câbles lumineux.
  const livres = [...cercle(6, 0.26, 0.95), ...cercle(4, 0.14, 1.18, 0.6)].flatMap((p, i) => {
    const c = COULEURS[i % COULEURS.length];
    return [
      piece(boite(0.11, 0.015, 0.14), c, [p.x - 0.05, p.y, p.z], [0, -p.a, 0.4]),
      piece(boite(0.11, 0.015, 0.14), c, [p.x + 0.05, p.y, p.z], [0, -p.a, -0.4]),
    ];
  });
  const racines = cercle(5, 0.26, 0.11).map((p) => piece(boite(0.36, 0.025, 0.025), CYAN, [p.x, p.y, p.z], [0, -p.a, 0]));
  return {
    jouet: [
      base(0x8a5a3c),
      piece(cylindre(0.07, 0.12, 0.8, 7), 0x8a5a3c, [0, 0.5, 0]),
      piece(cylindre(0.035, 0.05, 0.36, 6), 0x8a5a3c, [0.12, 0.86, 0], [0, 0, -0.7]),
      piece(cylindre(0.035, 0.05, 0.36, 6), 0x8a5a3c, [-0.12, 0.86, 0], [0, 0, 0.7]),
      ...livres,
    ],
    lumineux: racines,
  };
}

/** Sculptures des œuvres du Met, indexées par slug. */
export const SCULPTURES_METROPOLITAN: RegistreSculptures = {
  'ia-cree-film-idee': iaFilm,
  'supraconducteur-temperature-ambiante': supraconducteur,
  'greffe-complete-visage-recuperation': greffeVisage,
  'traducteur-symptomes': traducteurSymptomes,
  'quadruple-salto-gymnastique': quadrupleSalto,
  'esport-milliard-spectateurs': esport,
  'concert-virtuel-500-millions': concertVirtuel,
  'morceau-dix-milliards-ecoutes': morceauDixMilliards,
  'serie-filmee-dans-espace': serieEspace,
  'bibliotheque-numerique-oeuvres-humanite': bibliotheque,
};
