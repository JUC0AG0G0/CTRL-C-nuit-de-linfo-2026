import type { Obstacle, PlanMusee, Rect } from '../interieur/types';

/** Couleurs du Palais en jouet : murs rouges, marbre blanc, dalles grises, pelouse du jardin. */
export const ROUGE = 0xc72530;
export const MARBRE = 0xfff0d7;
const DALLES = 0xcfc8bd;
const BOIS_DORE = 0xe7c47e;
const VERDURE = 0x8cc46b;
const PARQUET = 0xb8794a;

/** La rivière aux eaux d'or traverse la cour d'ouest en est ; on la franchit par cinq ponts. */
export const RIVIERE: Rect = { x0: -12, z0: 13, x1: 12, z1: 15 };
export const PONTS: readonly { x: number; largeur: number }[] = [
  { x: -6, largeur: 1.6 },
  { x: -3, largeur: 1.6 },
  { x: 0, largeur: 2.2 },
  { x: 3, largeur: 1.6 },
  { x: 6, largeur: 1.6 },
];

/** Morceaux de rivière entre les ponts (obstacles). */
export function eauEntrePonts(): Rect[] {
  const morceaux: Rect[] = [];
  let x = RIVIERE.x0;
  for (const p of PONTS) {
    morceaux.push({ ...RIVIERE, x0: x, x1: p.x - p.largeur / 2 });
    x = p.x + p.largeur / 2;
  }
  morceaux.push({ ...RIVIERE, x0: x });
  return morceaux;
}

/** Estrade du grand fauteuil doré, au nord de la salle. */
export const ESTRADE: Rect = { x0: -3, z0: -8, x1: 3, z1: -5.6 };
export const COLONNES: readonly { x: number; z: number }[] = [-4.5, 4.5].flatMap((x) => [-4, 0, 4].map((z) => ({ x, z })));
export const LIONS: readonly { x: number; z: number }[] = [
  { x: -2.6, z: 23.4 },
  { x: 2.6, z: 23.4 },
];
export const ROCAILLES: readonly Obstacle[] = [
  { x: -9, z: -11, rayon: 1.3 },
  { x: 9.5, z: -11.5, rayon: 1 },
  { x: 3.5, z: -12.5, rayon: 0.8 },
];
export const PAVILLON: Obstacle = { x: -2.5, z: -13, rayon: 1.5 };
export const CYPRES: readonly { x: number; z: number }[] = [
  { x: -10.5, z: -22.5 },
  { x: 10.5, z: -22.5 },
  { x: -4, z: -22.5 },
  { x: 6, z: -11 },
];
/** Horloges anciennes le long de la galerie : x, z et le mur auquel elles s'adossent. */
export const HORLOGES: readonly { x: number; z: number; murOuest: boolean }[] = [
  { x: 12.45, z: -13, murOuest: true },
  { x: 12.45, z: -4, murOuest: true },
  { x: 16.55, z: -16, murOuest: false },
  { x: 16.55, z: -7.5, murOuest: false },
  { x: 16.55, z: 4, murOuest: false },
];

const EST = Math.PI / 2;
const OUEST = -Math.PI / 2;
const SUD = 0;

/**
 * Le Musée du Palais (Cité interdite), en jouet : une seule boucle.
 * Porte du Méridien → cour des ponts de marbre → salle de l'Harmonie suprême → jardin impérial
 * → galerie des horloges → retour dans la cour. Évocation stylisée, pas un plan exact.
 */
export const PLAN_PALAIS: PlanMusee = {
  zones: [
    { id: 'porte', nom: 'la Porte du Méridien', rect: { x0: -6, z0: 22, x1: 6, z1: 30 }, hauteurMur: 3.4, couleurMur: ROUGE, couleurSol: DALLES },
    { id: 'cour', nom: 'la cour des ponts de marbre', rect: { x0: -12, z0: 6, x1: 12, z1: 22 }, hauteurMur: 3.4, couleurMur: ROUGE, couleurSol: DALLES },
    { id: 'salle', nom: 'la salle de l’Harmonie suprême', rect: { x0: -9, z0: -8, x1: 9, z1: 6 }, hauteurMur: 4.4, couleurMur: ROUGE, couleurSol: BOIS_DORE },
    { id: 'jardin', nom: 'le jardin impérial', rect: { x0: -12, z0: -24, x1: 12, z1: -8 }, hauteurMur: 3, couleurMur: ROUGE, couleurSol: VERDURE },
    { id: 'galerie', nom: 'la galerie des horloges', rect: { x0: 12, z0: -24, x1: 17, z1: 10 }, hauteurMur: 3.6, couleurMur: ROUGE, couleurSol: PARQUET, parquet: true },
  ],
  portes: [
    { zones: ['porte', 'cour'], rect: { x0: -1.5, z0: 20.5, x1: 1.5, z1: 23.5 } },
    { zones: ['cour', 'salle'], rect: { x0: -2, z0: 4.5, x1: 2, z1: 7.5 } },
    { zones: ['salle', 'jardin'], rect: { x0: -7.3, z0: -9.5, x1: -4.7, z1: -6.5 } },
    { zones: ['jardin', 'galerie'], rect: { x0: 10.5, z0: -18.3, x1: 13.5, z1: -15.7 } },
    { zones: ['galerie', 'cour'], rect: { x0: 10.5, z0: 7.2, x1: 13.5, z1: 9.8 } },
  ],
  emplacements: [
    { slug: 'fabrique-locale-eau-potable', zone: 'cour', x: 7, z: 18, regard: OUEST },
    { slug: 'gratte-ciel-autonome-energie-alimentation', zone: 'salle', x: 0, z: -1.5, regard: SUD, vitrine: true },
    { slug: 'fenetre-solaire', zone: 'galerie', x: 16, z: -20, regard: OUEST },
    { slug: 'assistant-robotique-domestique', zone: 'galerie', x: 16, z: -11, regard: OUEST },
    { slug: 'monde-virtuel-millions-joueurs', zone: 'galerie', x: 13, z: -8, regard: EST },
    { slug: 'jeu-univers-evolutif-autonome', zone: 'galerie', x: 16, z: -2, regard: OUEST },
    { slug: 'bd-enrichie-par-les-lecteurs', zone: 'galerie', x: 13, z: 1, regard: EST },
    { slug: 'renouvelables-80-electricite-mondiale', zone: 'jardin', x: -7, z: -19, regard: SUD },
    { slug: 'greffe-organe-imprime-3d', zone: 'jardin', x: 0, z: -21, regard: SUD },
    { slug: 'musique-vibrations-emotions', zone: 'jardin', x: 7, z: -19, regard: SUD },
  ],
  obstacles: [
    ...COLONNES.map((c) => ({ ...c, rayon: 0.4 })),
    ...LIONS.map((l) => ({ ...l, rayon: 0.5 })),
    ...ROCAILLES,
    PAVILLON,
    ...CYPRES.map((c) => ({ ...c, rayon: 0.5 })),
  ],
  blocs: [...eauEntrePonts(), ESTRADE],
  bancs: [
    { x: -8, z: 19 },
    { x: 9, z: -14 },
  ],
  tableaux: [],
  decors: [],
  foule: [
    { x: -1.6, z: 2.4 },
    { x: 0, z: 2.8 },
    { x: 1.6, z: 2.4 },
    { x: -2.6, z: 1.2 },
    { x: 2.6, z: 1.2 },
  ],
  flanerie: [
    { x: -3, z: 2.5 },
    { x: 3, z: 2.5 },
    { x: -6, z: 0 },
    { x: 6, z: 0 },
  ],
  perchoirChat: {
    x: -9.5,
    z: -9.1,
    zone: 'jardin',
    regard: SUD,
    annonce: 'Un chat du palais s’installe au soleil, près des rochers du jardin impérial.',
  },
  depart: { x: 0, z: 27 },
};
