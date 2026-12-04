import type { Obstacle, PlanMusee, Tableau } from '../interieur/types';

/** Couleurs du Met en jouet (calcaire, crème, colonnes) et des galeries européennes. */
const CALCAIRE = 0xe8dac0;
const CREME = 0xf8efda;
const SAUGE = 0x9db59a;
const BORDEAUX = 0x8c2f3c;
const PARQUET = 0xc98b4e;
/** Altitude de l'étage des galeries européennes (m). */
export const ETAGE = 3.5;

const TOILES = [0x4f8ef7, 0xef6f8e, 0x6bbf73, 0xf2c14e, 0x9b6cf0, 0x2f6fb3, 0xff9f1c];

/** Grands cadres dorés accrochés le long du mur nord des galeries européennes. */
function cadres(x0: number, x1: number, pas: number, z: number): Tableau[] {
  const tableaux: Tableau[] = [];
  for (let x = x0, i = 0; x <= x1; x += pas, i++) tableaux.push({ x, z, surMurX: false, couleur: TOILES[i % TOILES.length] });
  return tableaux;
}

/** Grandes urnes à bouquets du Great Hall (le décor les dessine à ces endroits). */
export const URNES: readonly Obstacle[] = [
  { x: -9.5, z: -3.5, rayon: 0.75 },
  { x: 9.5, z: -3.5, rayon: 0.75 },
  { x: -9.5, z: 3.5, rayon: 0.75 },
  { x: 9.5, z: 3.5, rayon: 0.75 },
];

/** Plantes en pots de la cour américaine. */
export const POTS: readonly Obstacle[] = [
  { x: 22.5, z: 4.5, rayon: 0.8 },
  { x: 22.5, z: 13, rayon: 0.8 },
  { x: 17.5, z: 13, rayon: 0.8 },
];

/**
 * Le Metropolitan Museum, en jouet : une seule boucle.
 * Great Hall → grand escalier → galeries européennes (deux salons) → rampe → aile du temple de Dendour
 * → cour américaine → Great Hall. Évocation stylisée, pas un plan exact.
 */
export const PLAN_METROPOLITAN: PlanMusee = {
  zones: [
    { id: 'hall', nom: 'le Great Hall', rect: { x0: -12, z0: -6, x1: 12, z1: 6 }, hauteurMur: 7, couleurMur: CALCAIRE, couleurSol: CREME },
    {
      id: 'escalier',
      nom: 'le grand escalier',
      rect: { x0: -4, z0: -20, x1: 4, z1: -6 },
      hauteurMur: 8,
      couleurMur: CALCAIRE,
      couleurSol: 0xf3e6cf,
      // Large escalier droit vers l'étage, palier en haut.
      rampe: { de: -8, a: -16, hauteur: ETAGE },
    },
    {
      id: 'europe',
      nom: 'les galeries européennes',
      rect: { x0: 4, z0: -22, x1: 17, z1: -12 },
      hauteurMur: 4.5,
      couleurMur: SAUGE,
      couleurSol: PARQUET,
      altitude: ETAGE,
      parquet: true,
    },
    {
      id: 'salon',
      nom: 'le salon bordeaux des galeries européennes',
      rect: { x0: 17, z0: -22, x1: 30, z1: -12 },
      hauteurMur: 4.5,
      couleurMur: BORDEAUX,
      couleurSol: PARQUET,
      altitude: ETAGE,
      parquet: true,
    },
    {
      id: 'rampe',
      nom: 'la rampe du temple',
      rect: { x0: 30, z0: -22, x1: 36, z1: -4 },
      hauteurMur: 4.5,
      couleurMur: 0xf3e6cf,
      couleurSol: CALCAIRE,
      // Rampe douce qui redescend de l'étage vers l'aile du temple.
      altitude: ETAGE,
      rampe: { de: -18, a: -8, hauteur: -ETAGE },
    },
    {
      id: 'dendour',
      nom: 'l’aile du temple de Dendour',
      rect: { x0: 24, z0: -4, x1: 50, z1: 16 },
      hauteurMur: 8,
      couleurMur: CREME,
      couleurSol: CALCAIRE,
      murVitre: 'est',
    },
    { id: 'cour', nom: 'la cour américaine', rect: { x0: 12, z0: -4, x1: 24, z1: 14 }, hauteurMur: 7, couleurMur: CREME, couleurSol: 0xece6da },
  ],
  portes: [
    { zones: ['hall', 'escalier'], rect: { x0: -3, z0: -7.5, x1: 3, z1: -4.5 } },
    { zones: ['escalier', 'europe'], rect: { x0: 2.5, z0: -19.5, x1: 5.5, z1: -16.5 } },
    { zones: ['europe', 'salon'], rect: { x0: 15.5, z0: -19, x1: 18.5, z1: -15 } },
    { zones: ['salon', 'rampe'], rect: { x0: 28.5, z0: -21, x1: 31.5, z1: -18.5 } },
    { zones: ['rampe', 'dendour'], rect: { x0: 31, z0: -5.5, x1: 35, z1: -2.5 } },
    { zones: ['dendour', 'cour'], rect: { x0: 22.5, z0: 7, x1: 25.5, z1: 11 } },
    { zones: ['cour', 'hall'], rect: { x0: 10.5, z0: 0, x1: 13.5, z1: 4 } },
  ],
  emplacements: [
    { slug: 'ia-cree-film-idee', zone: 'hall', x: 4.5, z: -2.5, regard: 0 },
    { slug: 'quadruple-salto-gymnastique', zone: 'escalier', x: 0, z: -18.8, regard: 0 },
    { slug: 'bibliotheque-numerique-oeuvres-humanite', zone: 'europe', x: 8, z: -20.5, regard: 0 },
    { slug: 'serie-filmee-dans-espace', zone: 'europe', x: 13.5, z: -20.5, regard: 0 },
    { slug: 'morceau-dix-milliards-ecoutes', zone: 'salon', x: 21, z: -20.5, regard: 0 },
    { slug: 'greffe-complete-visage-recuperation', zone: 'salon', x: 25.5, z: -20.5, regard: 0 },
    { slug: 'supraconducteur-temperature-ambiante', zone: 'dendour', x: 37, z: 10, regard: 0, vitrine: true },
    { slug: 'concert-virtuel-500-millions', zone: 'cour', x: 14.5, z: -1.5, regard: 0 },
    { slug: 'esport-milliard-spectateurs', zone: 'cour', x: 18, z: -1.5, regard: 0 },
    { slug: 'traducteur-symptomes', zone: 'cour', x: 21.5, z: -1.5, regard: 0 },
  ],
  obstacles: [
    // Banque d'accueil ronde au centre du Great Hall.
    { x: 0, z: 0, rayon: 1.6 },
    ...URNES,
    // Barrière devant l'œuvre-vedette de l'aile Dendour.
    { x: 37, z: 10, rayon: 1.8 },
    ...POTS,
  ],
  bancs: [
    { x: 10.5, z: -15 },
    { x: 23.5, z: -15 },
    { x: 17.5, z: 6.5 },
  ],
  blocs: [
    // Plateforme du temple de Dendour, puis le bassin devant elle (contre la verrière).
    { x0: 40, z0: -3, x1: 50, z1: 2 },
    { x0: 39, z0: 2, x1: 50, z1: 6.5 },
  ],
  tableaux: [...cadres(6, 15, 4.5, -22), ...cadres(19, 28, 4.5, -22)],
  // Le décor du Met (temple, bassin, verrière, massifs) est dans decor.ts.
  decors: [],
  foule: [
    { x: 35.3, z: 12.6 },
    { x: 38.8, z: 12.4 },
    { x: 39.6, z: 13.6 },
  ],
  // Plus de monde dans l'aile du temple : les visiteurs viennent aussi y flâner.
  flanerie: [
    { x: 28, z: 1 },
    { x: 29, z: 12.5 },
    { x: 33, z: 6 },
    { x: 43, z: 13.5 },
  ],
  perchoirChat: {
    zone: 'dendour',
    x: 38.4,
    z: 4.2,
    regard: Math.PI / 2,
    annonce: 'Un chat s’assoit au bord du bassin du temple de Dendour.',
  },
  depart: { x: 0, z: 3.5 },
};
