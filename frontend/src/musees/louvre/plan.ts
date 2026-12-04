import type { Decor, PlanMusee, Tableau } from '../interieur/types';

const PIERRE = 0xffe2ab;

/** Tableaux aux cadres dorés, accrochés régulièrement le long d'un mur est-ouest (z fixe). */
function rangee(x0: number, x1: number, pas: number, z: number, couleurs: readonly number[]): Tableau[] {
  const tableaux: Tableau[] = [];
  for (let x = x0, i = 0; x <= x1; x += pas, i++) {
    tableaux.push({ x, z, surMurX: false, couleur: couleurs[i % couleurs.length] });
  }
  return tableaux;
}

/** Même chose le long d'un mur nord-sud (x fixe). */
function colonne(z0: number, z1: number, pas: number, x: number, couleurs: readonly number[]): Tableau[] {
  return rangee(z0, z1, pas, x, couleurs).map((t) => ({ x: t.z, z: t.x, surMurX: true, couleur: t.couleur }));
}

const TOILES = [0x4f8ef7, 0xef6f8e, 0x6bbf73, 0xf2c14e, 0x9b6cf0, 0x2f6fb3];

const decors = (type: Decor['type'], points: readonly (readonly [number, number])[], couleur?: number, rot?: number): Decor[] =>
  points.map(([x, z]) => ({ type, x, z, couleur, rot }));

/**
 * Le Louvre, en jouet et resserré : une boucle de six petites salles bien remplies.
 * Hall Napoléon → Grande Galerie → Salle des États → Salles rouges → cour Marly → Hall,
 * avec l'escalier Daru en cul-de-sac au nord du hall.
 */
export const PLAN_LOUVRE: PlanMusee = {
  zones: [
    { id: 'hall', nom: 'le Hall Napoléon', rect: { x0: -5, z0: -5, x1: 5, z1: 5 }, hauteurMur: 4.2, couleurMur: PIERRE, couleurSol: 0xf4ead6 },
    {
      id: 'daru',
      nom: 'l’escalier Daru',
      rect: { x0: -2.5, z0: -13, x1: 2.5, z1: -5 },
      hauteurMur: 5.5,
      couleurMur: 0xe9d9bd,
      couleurSol: 0xe3d3b5,
      rampe: { de: -6, a: -10.5, hauteur: 1.8 },
    },
    {
      id: 'galerie',
      nom: 'la Grande Galerie',
      rect: { x0: 5, z0: -2.5, x1: 23, z1: 2.5 },
      hauteurMur: 4,
      couleurMur: 0xf3e6cf,
      couleurSol: 0xc98b4e,
      parquet: true,
    },
    { id: 'etats', nom: 'la Salle des États', rect: { x0: 23, z0: -5, x1: 31, z1: 5 }, hauteurMur: 4, couleurMur: 0x8fa3b8, couleurSol: 0xd8cdb9 },
    {
      id: 'rouges',
      nom: 'les Salles rouges',
      rect: { x0: 23, z0: 5, x1: 31, z1: 11 },
      hauteurMur: 4,
      couleurMur: 0xa3242c,
      couleurSol: 0xb97a43,
      parquet: true,
    },
    { id: 'cour', nom: 'la cour Marly', rect: { x0: 5, z0: 2.5, x1: 23, z1: 11 }, hauteurMur: 4.5, couleurMur: 0xf6eedd, couleurSol: 0xece6da },
  ],
  portes: [
    { zones: ['hall', 'daru'], rect: { x0: -1.8, z0: -6, x1: 1.8, z1: -4 } },
    { zones: ['hall', 'galerie'], rect: { x0: 4, z0: -1.4, x1: 6, z1: 1.4 } },
    { zones: ['hall', 'cour'], rect: { x0: 4, z0: 3, x1: 6, z1: 4.6 } },
    { zones: ['galerie', 'etats'], rect: { x0: 22, z0: -1.4, x1: 24, z1: 1.4 } },
    { zones: ['etats', 'rouges'], rect: { x0: 25, z0: 4, x1: 29, z1: 6 } },
    { zones: ['rouges', 'cour'], rect: { x0: 22, z0: 7, x1: 24, z1: 9.5 } },
  ],
  emplacements: [
    { slug: 'premiere-femme-sur-la-lune', zone: 'daru', x: 0, z: -11.8, regard: 0 },
    { slug: 'premiere-colonie-lunaire', zone: 'galerie', x: 7.8, z: -1.6, regard: 0 },
    { slug: 'competition-sportive-lunaire', zone: 'galerie', x: 11.2, z: 1.6, regard: Math.PI },
    { slug: 'jeux-olympiques-multicontinentaux', zone: 'galerie', x: 14.6, z: -1.6, regard: 0 },
    { slug: 'iter-etape-fusion', zone: 'galerie', x: 18, z: 1.6, regard: Math.PI },
    { slug: 'roman-le-plus-vendu', zone: 'galerie', x: 21.2, z: -1.6, regard: 0 },
    { slug: 'nouvelle-forme-energie', zone: 'etats', x: 29.6, z: 0, regard: -Math.PI / 2, vitrine: true },
    { slug: 'plus-grand-concert-histoire', zone: 'rouges', x: 25.6, z: 7.4, regard: 0 },
    { slug: 'nouveau-genre-litteraire', zone: 'rouges', x: 28.6, z: 7.4, regard: 0 },
    { slug: 'memorial-civilisations-humaines', zone: 'cour', x: 14, z: 6.8, regard: 0, rayon: 0.75 },
  ],
  obstacles: [
    // Escalier en colimaçon au centre du hall.
    { x: 0, z: -0.8, rayon: 1.5 },
    // Barrière devant l'œuvre star de la Salle des États.
    { x: 29.6, z: 0, rayon: 1.8 },
  ],
  bancs: [
    { x: 24.6, z: -3.2 },
    { x: 24.6, z: 3.2 },
    { x: 10, z: 9.6 },
    { x: 18, z: 9.6 },
  ],
  // Seulement sur les murs du fond (nord, est, ouest) : les murs côté caméra sont abaissés.
  tableaux: [
    ...rangee(9.5, 20, 3.5, -2.5, TOILES),
    ...rangee(25, 29, 4, -5, [0x6bbf73, 0xc72530]),
    ...colonne(-3.5, -2, 1.5, 31, TOILES.slice(2)),
    ...colonne(2, 3.5, 1.5, 31, TOILES.slice(3)),
    ...colonne(6.5, 9.5, 3, 31, [0xf2c14e, 0x2f6fb3]),
    ...rangee(-3, 3, 6, -5, [0x9b6cf0, 0xef6f8e]),
  ],
  decors: [
    // Hall : accueil, plantes, colonnes.
    { type: 'accueil', x: -3.2, z: 3, rot: 0 },
    ...decors('plante', [
      [-4.2, -4.2],
      [4.2, -4.2],
      [-4.2, -1.2],
    ]),
    ...decors('colonne', [
      [-1.9, -4.4],
      [1.9, -4.4],
    ]),
    ...decors('tapis', [[0, 2.6]], 0xc72530),
    // Escalier Daru : tapis rouge sur les marches, colonnes en haut.
    ...decors('colonne', [
      [-2, -12.4],
      [2, -12.4],
    ]),
    // Grande Galerie : bustes entre les œuvres, appliques.
    ...decors('buste', [
      [9.5, 1.9],
      [16.3, 1.9],
      [19.8, -1.9],
    ]),
    ...decors('applique', [
      [11.2, -2.4],
      [18.2, -2.4],
    ]),
    // Salle des États : potelets, tapis, vases.
    ...decors('tapis', [[26.4, 0]], 0x2f6fb3, Math.PI / 2),
    ...decors('vase', [
      [30.3, -4.3],
      [30.3, 4.3],
    ], 0x4f8ef7),
    // Salles rouges : vases, plante, applique.
    ...decors('vase', [[30.3, 5.8]], 0xf6ae30),
    ...decors('plante', [[23.8, 10.3]]),
    // Cour Marly : bustes sur socles, plantes en pots, tapis de gravier.
    ...decors('buste', [
      [8.5, 4],
      [19.5, 4],
      [8.5, 9.8],
    ]),
    ...decors('plante', [
      [6, 10.2],
      [22, 3.4],
      [12, 10.2],
      [16, 10.2],
    ]),
  ],
  foule: [
    { x: 26.9, z: -0.7 },
    { x: 27.1, z: 0.8 },
  ],
  depart: { x: 0, z: 3.4 },
};
