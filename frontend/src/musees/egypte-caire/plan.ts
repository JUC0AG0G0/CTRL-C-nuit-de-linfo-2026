import type { PlanMusee } from '../interieur/types';

/** Cinq salles aux couleurs de la pierre, de l'ocre et du lapis. */
export const PLAN_CAIRE: PlanMusee = {
  zones: [
    { id: 'entree', nom: 'le hall d’entrée', rect: { x0: -7, z0: -6, x1: 7, z1: 6 }, hauteurMur: 4.2, couleurMur: 0xffe2ab, couleurSol: 0xf4ead6 },
    { id: 'galerie', nom: 'la galerie des découvertes', rect: { x0: -7, z0: -18, x1: 7, z1: -6 }, hauteurMur: 4.2, couleurMur: 0xe9c99c, couleurSol: 0xc98b4e, parquet: true },
    { id: 'vivant', nom: 'la galerie du vivant', rect: { x0: -19, z0: -6, x1: -7, z1: 6 }, hauteurMur: 4.2, couleurMur: 0xafe0c3, couleurSol: 0xe9dfbd },
    { id: 'medecine', nom: 'la salle de médecine', rect: { x0: 7, z0: -6, x1: 19, z1: 6 }, hauteurMur: 4.2, couleurMur: 0xaab7d8, couleurSol: 0xeae3e0 },
    { id: 'patrimoine', nom: 'la galerie du patrimoine', rect: { x0: -7, z0: 6, x1: 7, z1: 18 }, hauteurMur: 4.2, couleurMur: 0xc98b79, couleurSol: 0xe9c99c },
  ],
  portes: [
    { zones: ['entree', 'galerie'], rect: { x0: -2, z0: -7.5, x1: 2, z1: -4.5 } },
    { zones: ['entree', 'vivant'], rect: { x0: -8.5, z0: -2, x1: -5.5, z1: 2 } },
    { zones: ['entree', 'medecine'], rect: { x0: 5.5, z0: -2, x1: 8.5, z1: 2 } },
    { zones: ['entree', 'patrimoine'], rect: { x0: -2, z0: 4.5, x1: 2, z1: 7.5 } },
  ],
  emplacements: [
    { slug: 'preuve-experimentale-matiere-noire', zone: 'galerie', x: -4, z: -13, regard: 0 },
    { slug: 'nouvelle-particule-fondamentale', zone: 'galerie', x: 4, z: -13, regard: 0 },
    { slug: 'unification-relativite-quantique', zone: 'galerie', x: 0, z: -16, regard: 0 },
    { slug: 'organisme-vivant-artificiel', zone: 'vivant', x: -12, z: -3, regard: 0 },
    { slug: 'nouvelle-vie-microscopique', zone: 'vivant', x: -16, z: 0, regard: Math.PI / 2 },
    { slug: 'nouvelle-espece-animale', zone: 'vivant', x: -12, z: 3, regard: Math.PI },
    { slug: 'reconstruction-ecosystemes-disparus', zone: 'patrimoine', x: 3, z: 11, regard: Math.PI },
    { slug: 'traitement-cancers-incurables', zone: 'medecine', x: 13, z: -3, regard: 0 },
    { slug: 'vaccin-maladie-incurable', zone: 'medecine', x: 13, z: 3, regard: Math.PI },
    { slug: 'civilisation-humaine-ancienne', zone: 'patrimoine', x: -3, z: 11, regard: Math.PI },
  ],
  obstacles: [],
  bancs: [{ x: 5, z: 15 }, { x: 16, z: 4 }],
  tableaux: [
    { x: -4, z: -18, surMurX: false, couleur: 0x2f6fb3 },
    { x: 4, z: -18, surMurX: false, couleur: 0xf2c14e },
  ],
  decors: [
    { type: 'tapis', x: 0, z: 0, couleur: 0x2f6fb3 },
    { type: 'accueil', x: 4, z: -4, couleur: 0xc98b4e },
    { type: 'vase', x: -4, z: -4, couleur: 0x2f6fb3 },
    { type: 'colonne', x: -5.7, z: -8.5 },
    { type: 'colonne', x: 5.7, z: -8.5 },
    { type: 'applique', x: -5.4, z: -17.9 },
    { type: 'applique', x: 5.4, z: -17.9 },
    { type: 'plante', x: -17.5, z: -4.5 },
    { type: 'plante', x: 17.5, z: -4.5 },
    { type: 'buste', x: -5, z: 15, couleur: 0xe9c99c },
    { type: 'vase', x: 0, z: 16, couleur: 0xc98b79 },
  ],
  foule: [],
  depart: { x: 0, z: 0 },
};
