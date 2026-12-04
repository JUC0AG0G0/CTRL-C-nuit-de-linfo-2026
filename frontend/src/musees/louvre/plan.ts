import type { PlanMusee, Tableau } from '../interieur/types';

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

/**
 * Le Louvre, en jouet : une boucle compacte de six salles.
 * Hall Napoléon → Grande Galerie → Salle des États → Salles rouges → cour Marly → Hall,
 * avec l'escalier Daru en cul-de-sac au nord du hall.
 */
export const PLAN_LOUVRE: PlanMusee = {
  zones: [
    { id: 'hall', nom: 'le Hall Napoléon', rect: { x0: -8, z0: -8, x1: 8, z1: 8 }, hauteurMur: 5.5, couleurMur: PIERRE, couleurSol: 0xf4ead6 },
    {
      id: 'daru',
      nom: 'l’escalier Daru',
      rect: { x0: -4, z0: -21, x1: 4, z1: -8 },
      hauteurMur: 7,
      couleurMur: 0xe9d9bd,
      couleurSol: 0xe3d3b5,
      rampe: { de: -9.5, a: -16, hauteur: 2.4 },
    },
    {
      id: 'galerie',
      nom: 'la Grande Galerie',
      rect: { x0: 8, z0: -3, x1: 40, z1: 3 },
      hauteurMur: 5,
      couleurMur: 0xf3e6cf,
      couleurSol: 0xc98b4e,
      parquet: true,
    },
    { id: 'etats', nom: 'la Salle des États', rect: { x0: 40, z0: -8, x1: 54, z1: 8 }, hauteurMur: 5, couleurMur: 0x8fa3b8, couleurSol: 0xd8cdb9 },
    {
      id: 'rouges',
      nom: 'les Salles rouges',
      rect: { x0: 40, z0: 8, x1: 54, z1: 18 },
      hauteurMur: 5,
      couleurMur: 0xa3242c,
      couleurSol: 0xb97a43,
      parquet: true,
    },
    { id: 'cour', nom: 'la cour Marly', rect: { x0: 8, z0: 3, x1: 40, z1: 18 }, hauteurMur: 6, couleurMur: 0xf6eedd, couleurSol: 0xece6da },
  ],
  portes: [
    { zones: ['hall', 'daru'], rect: { x0: -3, z0: -9.5, x1: 3, z1: -6.5 } },
    { zones: ['hall', 'galerie'], rect: { x0: 6.5, z0: -2, x1: 9.5, z1: 2 } },
    { zones: ['hall', 'cour'], rect: { x0: 6.5, z0: 5.6, x1: 9.5, z1: 7.6 } },
    { zones: ['galerie', 'etats'], rect: { x0: 38.5, z0: -2, x1: 41.5, z1: 2 } },
    { zones: ['etats', 'rouges'], rect: { x0: 44, z0: 6.5, x1: 50, z1: 9.5 } },
    { zones: ['rouges', 'cour'], rect: { x0: 38.5, z0: 11, x1: 41.5, z1: 15 } },
  ],
  emplacements: [
    { slug: 'premiere-femme-sur-la-lune', zone: 'daru', x: 0, z: -18.6, regard: 0 },
    { slug: 'premiere-colonie-lunaire', zone: 'galerie', x: 13, z: -2, regard: 0 },
    { slug: 'competition-sportive-lunaire', zone: 'galerie', x: 19, z: 2, regard: Math.PI },
    { slug: 'jeux-olympiques-multicontinentaux', zone: 'galerie', x: 25, z: -2, regard: 0 },
    { slug: 'iter-etape-fusion', zone: 'galerie', x: 31, z: 2, regard: Math.PI },
    { slug: 'roman-le-plus-vendu', zone: 'galerie', x: 37, z: -2, regard: 0 },
    { slug: 'nouvelle-forme-energie', zone: 'etats', x: 51.5, z: 0, regard: -Math.PI / 2, vitrine: true },
    { slug: 'plus-grand-concert-histoire', zone: 'rouges', x: 44, z: 14.5, regard: 0 },
    { slug: 'nouveau-genre-litteraire', zone: 'rouges', x: 50.5, z: 14.5, regard: 0 },
    { slug: 'memorial-civilisations-humaines', zone: 'cour', x: 24, z: 11.5, regard: 0 },
  ],
  obstacles: [
    // Escalier en colimaçon au centre du hall.
    { x: 0, z: 0, rayon: 2.2 },
    // Barrière devant l'œuvre star de la Salle des États.
    { x: 51.5, z: 0, rayon: 2.6 },
    // Massifs de la cour Marly.
    { x: 14, z: 15.5, rayon: 1 },
    { x: 34, z: 15.5, rayon: 1 },
  ],
  bancs: [
    { x: 46, z: -5.5 },
    { x: 46, z: 5.5 },
    { x: 18, z: 9 },
    { x: 30, z: 9 },
  ],
  // Seulement sur les murs du fond (nord, est, ouest) : les murs côté caméra sont abaissés.
  tableaux: [
    ...rangee(10, 38, 6, -3, TOILES),
    ...rangee(43, 51, 4, -8, [0x6bbf73, 0xc72530, 0x4f8ef7]),
    ...colonne(10, 16, 3, 54, [0xf2c14e, 0x2f6fb3, 0xef6f8e]),
    ...colonne(-6, 6, 12, 54, TOILES.slice(2)),
  ],
  foule: [
    { x: 47.6, z: -1.2 },
    { x: 47.2, z: 0.6 },
    { x: 48, z: 1.8 },
  ],
  depart: { x: 0, z: 5 },
};
