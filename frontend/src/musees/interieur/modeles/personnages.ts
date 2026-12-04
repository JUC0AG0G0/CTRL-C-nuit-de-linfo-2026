import * as THREE from 'three';
import { boite, boule, cone, cylindre, fusionner, piece } from './fusion';

/** Personnages jouets : grosse tête, corps en capsule, pas de squelette (ils se dandinent). Face vers +z. */

const PEAU = 0xffd8b5;
const SOMBRE = 0x23265e;
const BLANC = 0xffffff;

/** Corps (jambes, buste, bras) d'un personnage, aux pieds en y = 0. */
function corps(couleur: number, jambes = SOMBRE) {
  return [
    piece(cylindre(0.1, 0.11, 0.38, 6), jambes, [-0.12, 0.19, 0]),
    piece(cylindre(0.1, 0.11, 0.38, 6), jambes, [0.12, 0.19, 0]),
    piece(new THREE.CapsuleGeometry(0.27, 0.32, 3, 8), couleur, [0, 0.72, 0]),
    piece(cylindre(0.07, 0.07, 0.4, 6), couleur, [-0.33, 0.72, 0], [0, 0, 0.18]),
    piece(cylindre(0.07, 0.07, 0.4, 6), couleur, [0.33, 0.72, 0], [0, 0, -0.18]),
  ];
}

/** Tête avec yeux et cheveux, posée au-dessus du corps. */
function tete(peau = PEAU, cheveux = 0x5a3825) {
  return [
    piece(boule(0.3, 1), peau, [0, 1.3, 0]),
    piece(boule(0.31, 1), cheveux, [0, 1.38, -0.05], [0, 0, 0], [1, 0.7, 1]),
    piece(boule(0.045, 0), SOMBRE, [-0.1, 1.32, 0.27]),
    piece(boule(0.045, 0), SOMBRE, [0.1, 1.32, 0.27]),
  ];
}

/** Le héros : un petit astronaute (combinaison blanche, casque à visière dorée, sac de survie). */
export function geometrieHeros(): THREE.BufferGeometry {
  const COMBI = 0xf7f7f7;
  const GRIS = 0xb7c0d0;
  return fusionner([
    // Bottes et jambes.
    piece(boite(0.17, 0.12, 0.26), 0x5a6a85, [-0.12, 0.06, 0.03]),
    piece(boite(0.17, 0.12, 0.26), 0x5a6a85, [0.12, 0.06, 0.03]),
    piece(cylindre(0.11, 0.12, 0.34, 8), COMBI, [-0.12, 0.29, 0]),
    piece(cylindre(0.11, 0.12, 0.34, 8), COMBI, [0.12, 0.29, 0]),
    // Combinaison, ceinture et écusson.
    piece(new THREE.CapsuleGeometry(0.3, 0.3, 3, 10), COMBI, [0, 0.74, 0]),
    piece(cylindre(0.31, 0.31, 0.08, 10), GRIS, [0, 0.56, 0]),
    piece(boite(0.12, 0.08, 0.02), 0x4f8ef7, [0.14, 0.86, 0.29]),
    piece(boite(0.08, 0.06, 0.02), 0xef6f8e, [-0.12, 0.84, 0.29]),
    // Bras et gants.
    piece(cylindre(0.08, 0.09, 0.42, 8), COMBI, [-0.36, 0.74, 0], [0, 0, 0.2]),
    piece(cylindre(0.08, 0.09, 0.42, 8), COMBI, [0.36, 0.74, 0], [0, 0, -0.2]),
    piece(boule(0.09, 1), GRIS, [-0.41, 0.52, 0]),
    piece(boule(0.09, 1), GRIS, [0.41, 0.52, 0]),
    // Casque, collerette et visière dorée.
    piece(cylindre(0.2, 0.24, 0.1, 10), GRIS, [0, 1.08, 0]),
    piece(boule(0.33, 2), COMBI, [0, 1.36, 0]),
    piece(boule(0.25, 2), 0xf6ae30, [0, 1.36, 0.13], [0, 0, 0], [1, 0.8, 0.75]),
    piece(boule(0.05, 0), 0xfff8e7, [0.08, 1.44, 0.31]),
    // Sac de survie et antenne.
    piece(boite(0.44, 0.5, 0.22), 0xdcdcdc, [0, 0.82, -0.32]),
    piece(boite(0.2, 0.12, 0.03), 0x4f8ef7, [0, 0.9, -0.44]),
    piece(cylindre(0.015, 0.015, 0.3, 4), GRIS, [0.15, 1.2, -0.32]),
    piece(boule(0.04, 0), 0xef6f8e, [0.15, 1.36, -0.32]),
  ]);
}

/** Corps blanc d'un visiteur : la couleur du vêtement vient de l'instance. */
export function geometrieCorpsVisiteur(): THREE.BufferGeometry {
  return fusionner(corps(BLANC, 0x9aa0c8));
}

/** Tête blanche d'un visiteur : la couleur de peau vient de l'instance (les cheveux restent foncés). */
export function geometrieTeteVisiteur(): THREE.BufferGeometry {
  return fusionner(tete(BLANC, 0x6b5a4e));
}

/** Chat orange, assis ou trottinant. */
export function geometrieChat(): THREE.BufferGeometry {
  const ROUX = 0xf2994a;
  return fusionner([
    piece(new THREE.CapsuleGeometry(0.12, 0.3, 3, 8), ROUX, [0, 0.2, 0], [Math.PI / 2, 0, 0]),
    piece(boule(0.13, 1), ROUX, [0, 0.33, 0.28]),
    piece(cone(0.05, 0.1, 4), ROUX, [-0.07, 0.45, 0.28]),
    piece(cone(0.05, 0.1, 4), ROUX, [0.07, 0.45, 0.28]),
    piece(cylindre(0.025, 0.03, 0.35, 5), ROUX, [0, 0.33, -0.3], [-0.7, 0, 0]),
    ...[-0.08, 0.08].flatMap((x) => [
      piece(cylindre(0.03, 0.03, 0.14, 5), ROUX, [x, 0.07, 0.15]),
      piece(cylindre(0.03, 0.03, 0.14, 5), ROUX, [x, 0.07, -0.15]),
    ]),
    piece(boule(0.025, 0), SOMBRE, [-0.05, 0.36, 0.4]),
    piece(boule(0.025, 0), SOMBRE, [0.05, 0.36, 0.4]),
  ]);
}

/** Visiteuse âgée avec son déambulateur. */
export function geometrieDeambulateur(): THREE.BufferGeometry {
  const METAL = 0xb7c0d0;
  return fusionner([
    ...corps(0x9b6cf0, 0x5b3e94),
    ...tete(PEAU, 0xe8e8f0),
    // Déambulateur devant elle.
    ...[-0.28, 0.28].flatMap((x) => [
      piece(cylindre(0.025, 0.025, 0.8, 5), METAL, [x, 0.4, 0.45]),
      piece(cylindre(0.025, 0.025, 0.8, 5), METAL, [x, 0.4, 0.8]),
      piece(cylindre(0.02, 0.02, 0.37, 5), METAL, [x, 0.78, 0.625], [Math.PI / 2, 0, 0]),
      piece(boule(0.05, 0), 0x6bbf73, [x, 0.03, 0.45]),
      piece(boule(0.05, 0), 0x6bbf73, [x, 0.03, 0.8]),
    ]),
    piece(cylindre(0.02, 0.02, 0.58, 5), METAL, [0, 0.78, 0.8], [0, 0, Math.PI / 2]),
  ]);
}

/** Agent de sécurité : uniforme bleu nuit, casquette et badge. */
export function geometrieAgent(): THREE.BufferGeometry {
  return fusionner([
    ...corps(0x2b2d6e, SOMBRE),
    ...tete(PEAU, 0x3b2a20),
    piece(cylindre(0.31, 0.31, 0.12, 10), SOMBRE, [0, 1.55, 0]),
    piece(boite(0.4, 0.04, 0.22), SOMBRE, [0, 1.5, 0.2]),
    piece(boule(0.06, 0), 0xf6ae30, [0.12, 0.85, 0.26]),
    piece(cylindre(0.04, 0.05, 0.22, 6), 0x8a93a6, [0.36, 0.55, 0.12], [Math.PI / 2, 0, 0]),
  ]);
}

/** Faisceau de la lampe torche (à poser sur l'agent). */
export function geometrieTorche(): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(0.55, 2.2, 10, 1, true);
  g.rotateX(-Math.PI / 2);
  g.translate(0.36, 0.45, 1.25);
  return g;
}
