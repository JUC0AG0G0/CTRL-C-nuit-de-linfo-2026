import { describe, expect, it } from 'vitest';
import { chemin, estLibre, hauteurSol, trajetLibre, voisines, zoneEn } from '../interieur/deplacement';
import { creerMateriaux } from '../interieur/modeles/fusion';
import { segmentsMurs } from '../interieur/modeles/decor';
import * as THREE from 'three';
import { aUneSculpture, creerSculpture } from '../interieur/modeles/sculptures';
import { decorMetropolitan } from './decor';
import { SCULPTURES_METROPOLITAN } from './sculptures';
import { verifierPlan } from '../interieur/verifierPlan';
import { OEUVRES_METROPOLITAN } from './oeuvres';
import { ETAGE, PLAN_METROPOLITAN } from './plan';

describe('œuvres du Metropolitan Museum', () => {
  it('compte 10 œuvres aux slugs uniques', () => {
    expect(OEUVRES_METROPOLITAN).toHaveLength(10);
    expect(new Set(OEUVRES_METROPOLITAN.map((o) => o.slug)).size).toBe(10);
  });

  it.each(OEUVRES_METROPOLITAN.map((o) => [o.slug, o] as const))('%s : année d’anticipation et textes complets', (_slug, o) => {
    expect(o.annee).toBeGreaterThanOrEqual(2026);
    expect(o.annee).toBeLessThanOrEqual(2046);
    expect(o.titre.length).toBeGreaterThan(10);
    expect(o.resume.length).toBeGreaterThan(20);
    expect(o.description.length).toBeGreaterThan(40);
  });

  it('ne publie aucune note éditoriale de l’équipe', () => {
    for (const o of OEUVRES_METROPOLITAN) {
      const texte = `${o.titre} ${o.resume} ${o.description}`;
      expect(texte).not.toMatch(/à préciser|devra être|Il faudra/i);
    }
  });
});

describe('plan du Metropolitan Museum', () => {
  verifierPlan(PLAN_METROPOLITAN, OEUVRES_METROPOLITAN, 'hall');

  it('forme une seule boucle qui revient au Great Hall', () => {
    const boucle = ['hall', 'escalier', 'europe', 'salon', 'rampe', 'dendour', 'cour', 'hall'];
    for (let i = 1; i < boucle.length; i++) expect(voisines(PLAN_METROPOLITAN, boucle[i - 1]), boucle[i]).toContain(boucle[i]);
    expect(new Set(boucle).size).toBe(PLAN_METROPOLITAN.zones.length);
  });

  it('répartit les œuvres comme prévu : 4 à l’étage, 3 dans la cour, la vedette en vitrine', () => {
    const parZone = (ids: string[]) => PLAN_METROPOLITAN.emplacements.filter((e) => ids.includes(e.zone)).length;
    expect(parZone(['europe', 'salon'])).toBe(4);
    expect(parZone(['cour'])).toBe(3);
    expect(PLAN_METROPOLITAN.emplacements.filter((e) => e.vitrine).map((e) => e.slug)).toEqual(['supraconducteur-temperature-ambiante']);
  });
});

describe('étage du Metropolitan Museum', () => {
  const plan = PLAN_METROPOLITAN;

  it('monte par le grand escalier jusqu’aux galeries, puis redescend par la rampe', () => {
    expect(hauteurSol(plan, 0, 0)).toBe(0); // Great Hall
    expect(hauteurSol(plan, 0, -12)).toBeCloseTo(ETAGE / 2); // mi-escalier
    expect(hauteurSol(plan, 0, -18)).toBe(ETAGE); // palier
    expect(hauteurSol(plan, 10, -16)).toBe(ETAGE); // galeries européennes
    expect(hauteurSol(plan, 33, -20)).toBe(ETAGE); // haut de la rampe
    expect(hauteurSol(plan, 33, -13)).toBeCloseTo(ETAGE / 2);
    expect(hauteurSol(plan, 33, -6)).toBe(0); // bas de la rampe
    expect(hauteurSol(plan, 30, 4)).toBe(0); // aile Dendour
  });

  it('n’a pas de marche de part et d’autre d’une porte', () => {
    for (const p of plan.portes) {
      const { x0, x1, z0, z1 } = p.rect;
      const verticale = x1 - x0 < z1 - z0; // la porte perce un mur nord-sud
      const [a, b] = verticale
        ? [hauteurSol(plan, x0 + 0.1, (z0 + z1) / 2), hauteurSol(plan, x1 - 0.1, (z0 + z1) / 2)]
        : [hauteurSol(plan, (x0 + x1) / 2, z0 + 0.1), hauteurSol(plan, (x0 + x1) / 2, z1 - 0.1)];
      expect(Math.abs(a - b), p.zones.join('-')).toBeLessThan(0.2);
    }
  });

  it('fait tout le tour de la boucle à pied sans franchir de mur', () => {
    const etapes = chemin(plan, plan.depart, { x: 28, z: 10 });
    for (const e of etapes) expect(estLibre(plan, e.x, e.z), JSON.stringify(e)).toBe(true);
  });
});

describe('vie du Met', () => {
  const plan = PLAN_METROPOLITAN;

  it('fait asseoir le chat au bord du bassin, jamais dedans', () => {
    const perchoir = plan.perchoirChat!;
    expect(zoneEn(plan, perchoir.x, perchoir.z)?.id).toBe(perchoir.zone);
    expect(estLibre(plan, perchoir.x, perchoir.z)).toBe(true);
    const [, bassin] = plan.blocs!;
    expect(perchoir.x).toBeGreaterThan(bassin.x0 - 1); // tout au bord
    expect(perchoir.annonce).toMatch(/bassin du temple de Dendour/);
    // Depuis l'entrée ouest de l'aile, le trajet évite l'eau.
    const de = { x: 24.8, z: 6 };
    expect(trajetLibre(plan, de, chemin(plan, de, perchoir))).toBe(true);
    // Depuis l'est, la ligne droite traverserait le bassin.
    expect(trajetLibre(plan, { x: 49.2, z: 12 }, [perchoir])).toBe(false);
  });

  it('attire davantage de flâneurs dans l’aile Dendour', () => {
    for (const p of plan.flanerie!) {
      expect(zoneEn(plan, p.x, p.z)?.id).toBe('dendour');
      expect(estLibre(plan, p.x, p.z)).toBe(true);
    }
    expect(plan.foule.every((p) => zoneEn(plan, p.x, p.z)?.id === 'dendour')).toBe(true);
  });
});

describe('décor du Metropolitan Museum', () => {
  it('ne marche ni dans le bassin ni sur la plateforme du temple', () => {
    expect(estLibre(PLAN_METROPOLITAN, 44, 4)).toBe(false);
    expect(estLibre(PLAN_METROPOLITAN, 45, 0)).toBe(false);
    expect(estLibre(PLAN_METROPOLITAN, 30, 4)).toBe(true);
  });

  it('remplace le mur est de l’aile Dendour par la verrière', () => {
    const murs = segmentsMurs(PLAN_METROPOLITAN);
    expect(murs.some((m) => m.x0 === 50 && m.x1 === 50)).toBe(false);
    expect(murs.some((m) => m.x0 === -12 && m.x1 === -12)).toBe(true);
  });

  it('range chaque objet de décor dans une salle du plan, avec des toits au-dessus', () => {
    const objets = decorMetropolitan(PLAN_METROPOLITAN, creerMateriaux());
    const salles = new Set(PLAN_METROPOLITAN.zones.map((z) => z.id));
    for (const { zone } of objets) expect(salles.has(zone as string)).toBe(true);
    const noms = objets.map((o) => o.objet.name);
    expect(noms).toEqual(expect.arrayContaining(['coupoles', 'urnes', 'accueil', 'caissons', 'temple', 'bassin', 'verriere-dendour', 'vitraux']));
    expect(objets.filter((o) => o.toit).map((o) => o.zone ?? '').sort((a, b) => a.localeCompare(b))).toEqual(['cour', 'escalier', 'europe', 'hall', 'salon']);
  });

  it('se contente des murs pour un plan sans bassin ni plateforme', () => {
    const objets = decorMetropolitan({ ...PLAN_METROPOLITAN, blocs: undefined }, creerMateriaux());
    expect(objets.some((o) => o.objet.name === 'bassin')).toBe(false);
  });
});

describe('sculptures-jouets du Met', () => {
  const mats = creerMateriaux();

  it.each(OEUVRES_METROPOLITAN.map((o) => [o.slug] as const))('%s : en deux maillages au plus, tient sur son socle', (slug) => {
    expect(aUneSculpture(slug, SCULPTURES_METROPOLITAN)).toBe(true);
    const groupe = creerSculpture(slug, mats, SCULPTURES_METROPOLITAN);
    expect(groupe.children.length).toBeGreaterThanOrEqual(1);
    expect(groupe.children.length).toBeLessThanOrEqual(2);
    const boite = new THREE.Box3().setFromObject(groupe);
    expect(boite.min.y).toBeGreaterThanOrEqual(-0.01); // posée sur le socle
    expect(boite.max.y).toBeLessThan(1.4);
    expect(Math.max(-boite.min.x, boite.max.x, -boite.min.z, boite.max.z)).toBeLessThan(0.8);
  });

  it('garde le même budget de formes pour toutes les sculptures', () => {
    const triangles = OEUVRES_METROPOLITAN.map((o) =>
      creerSculpture(o.slug, mats, SCULPTURES_METROPOLITAN).children.reduce(
        (n, m) => n + (m as THREE.Mesh).geometry.getAttribute('position').count / 3,
        0,
      ),
    );
    expect(Math.max(...triangles)).toBeLessThan(2500);
  });
});
