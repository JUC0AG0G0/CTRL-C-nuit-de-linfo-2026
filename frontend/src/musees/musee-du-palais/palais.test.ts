import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { estLibre, voisines, zoneEn } from '../interieur/deplacement';
import { creerMateriaux } from '../interieur/modeles/fusion';
import { aUneSculpture, creerSculpture } from '../interieur/modeles/sculptures';
import { verifierPlan } from '../interieur/verifierPlan';
import { cheminInterieur } from '../interieurs';
import { decorPalais } from './decor';
import { MUSEE_PALAIS } from './musee';
import { OEUVRES_PALAIS } from './oeuvres';
import { PLAN_PALAIS, PONTS, RIVIERE, eauEntrePonts } from './plan';
import { SCULPTURES_PALAIS } from './sculptures';

describe('œuvres du Musée du Palais', () => {
  it('reprend les 10 œuvres du Palais du seed, aux slugs uniques', () => {
    expect(OEUVRES_PALAIS).toHaveLength(10);
    expect(new Set(OEUVRES_PALAIS.map((o) => o.slug)).size).toBe(10);
    expect(OEUVRES_PALAIS.every((o) => o.annee >= 2026 && o.annee <= 2046)).toBe(true);
  });

  it('ne publie aucune note éditoriale de l’équipe', () => {
    for (const o of OEUVRES_PALAIS) {
      expect(`${o.titre} ${o.resume} ${o.description}`).not.toMatch(/à préciser|devra être|Il faudra/i);
    }
  });

  it('est relié à la fiche de la planète', () => {
    expect(cheminInterieur('musee-du-palais')).toBe('/musee/musee-du-palais');
    expect(MUSEE_PALAIS.id).toBe('musee-du-palais');
  });
});

describe('plan du Musée du Palais', () => {
  const plan = PLAN_PALAIS;
  verifierPlan(plan, OEUVRES_PALAIS, 'porte');

  it('forme une seule boucle : porte, cour, salle, jardin, galerie, retour dans la cour', () => {
    const boucle = ['cour', 'salle', 'jardin', 'galerie', 'cour'];
    for (let i = 1; i < boucle.length; i++) expect(voisines(plan, boucle[i - 1]), boucle[i]).toContain(boucle[i]);
    expect(voisines(plan, 'porte')).toEqual(['cour']);
    expect(plan.zones).toHaveLength(5);
  });

  it('ne franchit la rivière que par les ponts', () => {
    const milieu = (RIVIERE.z0 + RIVIERE.z1) / 2;
    expect(eauEntrePonts()).toHaveLength(PONTS.length + 1);
    for (const p of PONTS) expect(estLibre(plan, p.x, milieu), `pont ${p.x}`).toBe(true);
    expect(estLibre(plan, -9, milieu)).toBe(false);
    expect(estLibre(plan, 9, milieu)).toBe(false);
  });

  it('met la vedette en vitrine dans la salle, avec sa petite foule', () => {
    expect(plan.emplacements.filter((e) => e.vitrine).map((e) => e.slug)).toEqual(['gratte-ciel-autonome-energie-alimentation']);
    for (const p of [...plan.foule, ...(plan.flanerie ?? [])]) {
      expect(zoneEn(plan, p.x, p.z)?.id).toBe('salle');
      expect(estLibre(plan, p.x, p.z), JSON.stringify(p)).toBe(true);
    }
  });

  it('fait asseoir le chat dans le jardin, près des rochers', () => {
    const perchoir = plan.perchoirChat!;
    expect(zoneEn(plan, perchoir.x, perchoir.z)?.id).toBe('jardin');
    expect(estLibre(plan, perchoir.x, perchoir.z)).toBe(true);
    expect(perchoir.annonce).toMatch(/jardin impérial/);
  });
});

describe('décor du Musée du Palais', () => {
  it('range chaque objet dans une salle, avec les toits de la porte et du pavillon à part', () => {
    const objets = decorPalais(PLAN_PALAIS, creerMateriaux());
    const salles = new Set(PLAN_PALAIS.zones.map((z) => z.id));
    for (const { zone } of objets) expect(salles.has(zone as string)).toBe(true);
    expect(objets.map((o) => o.objet.name)).toEqual(
      expect.arrayContaining(['porte-meridien', 'pavillon-porte', 'riviere', 'salle-harmonie', 'jardin-imperial', 'pavillon-jardin', 'galerie-horloges']),
    );
    expect(objets.filter((o) => o.toit).map((o) => o.objet.name).sort((a, b) => a.localeCompare(b))).toEqual(['pavillon-jardin', 'pavillon-porte']);
    expect(decorPalais({ ...PLAN_PALAIS, zones: [] }, creerMateriaux())).toEqual([]);
  });
});

describe('sculptures-jouets du Palais', () => {
  const mats = creerMateriaux();

  it.each(OEUVRES_PALAIS.map((o) => [o.slug] as const))('%s : en deux maillages au plus, tient sur son socle', (slug) => {
    expect(aUneSculpture(slug, SCULPTURES_PALAIS)).toBe(true);
    const groupe = creerSculpture(slug, mats, SCULPTURES_PALAIS);
    expect(groupe.children.length).toBeGreaterThanOrEqual(1);
    expect(groupe.children.length).toBeLessThanOrEqual(2);
    const boite = new THREE.Box3().setFromObject(groupe);
    expect(boite.min.y).toBeGreaterThanOrEqual(-0.01);
    expect(boite.max.y).toBeLessThan(1.4);
    expect(Math.max(-boite.min.x, boite.max.x, -boite.min.z, boite.max.z)).toBeLessThan(0.8);
  });

  it('garde le même budget de formes pour toutes les sculptures', () => {
    const triangles = OEUVRES_PALAIS.map((o) =>
      creerSculpture(o.slug, mats, SCULPTURES_PALAIS).children.reduce(
        (n, m) => n + (m as THREE.Mesh).geometry.getAttribute('position').count / 3,
        0,
      ),
    );
    expect(Math.max(...triangles)).toBeLessThan(2500);
  });
});
