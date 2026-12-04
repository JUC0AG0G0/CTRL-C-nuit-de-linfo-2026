import { describe, expect, it } from 'vitest';
import { PLAN_CAIRE } from '../egypte-caire/plan';
import { PLAN_LOUVRE } from '../louvre/plan';
import { PLAN_METROPOLITAN } from '../metropolitan/plan';
import { PLAN_PALAIS } from '../musee-du-palais/plan';
import { MUR_BAS, boiteMur, segmentsMurs } from './modeles/decor';
import type { PlanMusee } from './types';

type Boite = ReturnType<typeof boiteMur>;
const AXES = [
  ['x0', 'x1'],
  ['y0', 'y1'],
  ['z0', 'z1'],
] as const;

const recouvre = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0) > 0.001;

/** Deux boîtes ont une face dans le même plan, tournée du même côté, qui se recouvre : elles scintillent. */
function facesSuperposees(a: Boite, b: Boite): boolean {
  return AXES.some(([min, max], i) => {
    const autres = AXES.filter((_, j) => j !== i);
    const plaquees = autres.every(([m0, m1]) => recouvre(a[m0], a[m1], b[m0], b[m1]));
    return plaquees && (Math.abs(a[min] - b[min]) < 0.001 || Math.abs(a[max] - b[max]) < 0.001);
  });
}

function conflits(boites: readonly Boite[]): string[] {
  return boites.flatMap((a, i) =>
    boites.slice(i + 1).flatMap((b) => (facesSuperposees(a, b) ? [JSON.stringify([a, b])] : [])),
  );
}

const PLANS: Record<string, PlanMusee> = {
  Louvre: PLAN_LOUVRE,
  Metropolitan: PLAN_METROPOLITAN,
  'Musée du Palais': PLAN_PALAIS,
  'Musée égyptien': PLAN_CAIRE,
};

describe.each(Object.entries(PLANS))('pas de textures superposées : %s', (_, plan) => {
  const murs = segmentsMurs(plan);

  it('aucun mur ne partage une face avec un autre, murs levés ou abaissés', () => {
    expect(conflits(murs.map((m) => boiteMur(m, m.hauteur)))).toEqual([]);
    expect(conflits(murs.map((m) => boiteMur(m, m.base + MUR_BAS)))).toEqual([]);
  });

  it('les sols de deux salles ne se recouvrent pas', () => {
    const zones = plan.zones;
    const chevauchements = zones.flatMap((a, i) =>
      zones
        .slice(i + 1)
        .filter((b) => recouvre(a.rect.x0, a.rect.x1, b.rect.x0, b.rect.x1) && recouvre(a.rect.z0, a.rect.z1, b.rect.z0, b.rect.z1))
        .map((b) => `${a.id}/${b.id}`),
    );
    expect(chevauchements).toEqual([]);
  });
});

describe('jonctions des murs', () => {
  const plan: PlanMusee = {
    zones: [
      { id: 'a', nom: 'la salle A', rect: { x0: 0, z0: 0, x1: 10, z1: 6 }, hauteurMur: 4, couleurMur: 1, couleurSol: 1 },
      { id: 'b', nom: 'la salle B', rect: { x0: 10, z0: 0, x1: 16, z1: 6 }, hauteurMur: 5, couleurMur: 2, couleurSol: 1 },
    ],
    portes: [{ zones: ['a', 'b'], rect: { x0: 9.5, z0: 2, x1: 10.5, z1: 4 } }],
    emplacements: [],
    obstacles: [],
    bancs: [],
    tableaux: [],
    decors: [],
    foule: [],
    depart: { x: 2, z: 2 },
  };
  const murs = segmentsMurs(plan);
  const mur = (x0: number, z0: number, x1: number, z1: number) =>
    murs.find((m) => m.x0 === x0 && m.z0 === z0 && m.x1 === x1 && m.z1 === z1);

  it('fusionne les murs alignés de deux salles et garde le plus haut', () => {
    expect(murs).toHaveLength(8);
    expect(mur(10, 0, 10, 2)?.hauteur).toBe(5);
  });

  it('ferme les coins, s’arrête contre un mur qui croise et dépasse dans les portes', () => {
    expect(mur(0, 0, 10, 0)).toMatchObject({ prolongeDebut: 0.2, prolongeFin: 0 });
    expect(mur(0, 0, 0, 6)).toMatchObject({ prolongeDebut: -0.2, prolongeFin: -0.2 });
    expect(mur(10, 0, 10, 2)).toMatchObject({ prolongeDebut: -0.2, prolongeFin: 0.2 });
    // Coin en L où le mur nord-sud est le plus haut : c'est lui qui remplit le coin.
    expect(mur(16, 0, 16, 6)).toMatchObject({ prolongeDebut: -0.2, prolongeFin: -0.2 });
    expect(conflits(murs.map((m) => boiteMur(m, m.hauteur)))).toEqual([]);
  });
});
