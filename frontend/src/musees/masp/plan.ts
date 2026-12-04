import type { PlanMusee } from '../interieur/types';

/** Parcours fictif en boucle, inspiré des espaces ouverts du MASP. */
export const PLAN_MASP: PlanMusee = {
  zones: [
    { id: 'praca', nom: 'la praça couverte', rect: { x0: -8, z0: -8, x1: 8, z1: 8 }, hauteurMur: 2.8, couleurMur: 0xffe2ab, couleurSol: 0xe9dfcf },
    { id: 'accueil', nom: 'le hall d’accueil', rect: { x0: -4, z0: -18, x1: 4, z1: -8 }, hauteurMur: 2.8, couleurMur: 0xfff0d7, couleurSol: 0xf4ead6 },
    { id: 'galerie-chevalets', nom: 'la galerie des chevalets', rect: { x0: 8, z0: -6, x1: 20, z1: 6 }, hauteurMur: 2.8, couleurMur: 0xe9f2f1, couleurSol: 0xe8e5d9 },
    { id: 'decouvertes', nom: 'la galerie des découvertes', rect: { x0: -4, z0: 8, x1: 4, z1: 20 }, hauteurMur: 2.8, couleurMur: 0xcde6e8, couleurSol: 0xe9dfcf },
    { id: 'imaginaires', nom: 'la galerie des imaginaires', rect: { x0: -20, z0: -6, x1: -8, z1: 6 }, hauteurMur: 2.8, couleurMur: 0x8e3039, couleurSol: 0x6b3940 },
  ],
  portes: [
    { zones: ['praca', 'accueil'], rect: { x0: -2, z0: -9, x1: 2, z1: -7 } },
    { zones: ['praca', 'galerie-chevalets'], rect: { x0: 7, z0: -2, x1: 9, z1: 2 } },
    { zones: ['praca', 'decouvertes'], rect: { x0: -2, z0: 7, x1: 2, z1: 9 } },
    { zones: ['praca', 'imaginaires'], rect: { x0: -9, z0: -2, x1: -7, z1: 2 } },
  ],
  emplacements: [
    { slug: 'nouveau-genre-musical-mondial', zone: 'galerie-chevalets', x: 11, z: -3.4, regard: 0 },
    { slug: 'concert-holographique-interactif', zone: 'galerie-chevalets', x: 17, z: -3.4, regard: 0 },
    { slug: 'serie-creee-par-ia', zone: 'galerie-chevalets', x: 11, z: 3.4, regard: Math.PI },
    { slug: 'sculpture-visible-depuis-espace', zone: 'galerie-chevalets', x: 17, z: 3.4, regard: Math.PI },
    { slug: 'organismes-materiaux-resistants', zone: 'decouvertes', x: -1.7, z: 12, regard: Math.PI },
    { slug: 'instrument-sons-planetes', zone: 'decouvertes', x: 1.7, z: 17, regard: Math.PI },
    { slug: 'orchestre-instruments-nouveaux', zone: 'imaginaires', x: -17, z: -3.4, regard: 0 },
    { slug: 'roman-chapitres-par-generation', zone: 'imaginaires', x: -11, z: -3.4, regard: 0 },
    { slug: 'fresque-histoire-humanite', zone: 'imaginaires', x: -17, z: 3.4, regard: Math.PI },
    { slug: 'oeuvre-emotions-humaines', zone: 'imaginaires', x: -11, z: 3.4, regard: Math.PI },
  ],
  obstacles: [],
  bancs: [{ x: -5.8, z: -5.8 }, { x: 5.8, z: 5.8 }, { x: -3, z: 18 }],
  tableaux: [],
  decors: [
    // Volume suspendu et quatre piliers rouges autour de la place publique.
    { type: 'volume-masp', x: 0, z: 0 },
    ...([-2.2, 2.2] as const).flatMap((x) => ([-3.5, 3.5] as const).map((z) => ({ type: 'pilier-masp' as const, x, z }))),
    { type: 'accueil', x: 0, z: -14, rot: Math.PI },
    { type: 'maquette-masp', x: 2.8, z: -11.2 },
    // Présentation aérée sur des chevalets inspirés du MASP.
    ...[
      { x: 11, z: -3.4, couleur: 0xef6f8e }, { x: 17, z: -3.4, couleur: 0x4f8ef7 },
      { x: 11, z: 3.4, couleur: 0xf2c14e }, { x: 17, z: 3.4, couleur: 0x6bbf73 },
    ].map(({ x, z, couleur }) => ({ type: 'cavalete-masp' as const, x, z, couleur })),
    { type: 'applique', x: 19.8, z: -4 }, { type: 'applique', x: 19.8, z: 4 },
    { type: 'tapis', x: 0, z: 13.5, couleur: 0x65b7dc },
    { type: 'plante', x: -3, z: 18 },
    { type: 'vase', x: -19, z: 0, couleur: 0xf6ae30 },
    { type: 'tapis', x: -14, z: 0, couleur: 0xc72530 },
  ],
  foule: [{ x: 12.2, z: -0.8 }, { x: 13.6, z: 0.6 }],
  depart: { x: 0, z: 0 },
};
