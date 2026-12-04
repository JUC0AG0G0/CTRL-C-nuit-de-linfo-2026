import { describe, expect, it } from 'vitest';
import { PLAN_LOUVRE } from '../louvre/plan';
import {
  DISTANCE_MAX,
  DISTANCE_MIN,
  adoucir,
  amortir,
  bornerDistance,
  interpoler,
  murGenant,
  positionSpectateur,
  vueOeuvre,
} from './camera';
import {
  chemin,
  deplacer,
  directionClavier,
  estLibre,
  estToucheDeplacement,
  hauteurSol,
  obstacles,
  voisines,
  zoneEn,
} from './deplacement';
import { TYPES_EVENEMENTS, creerHasard, creerPlanificateur } from './evenements';
import { PAUSE_AUTO, VITESSE_AUTO, ZOOM_DEFAUT, ZOOM_MAX, ZOOM_MIN, creerInspection } from './inspection';
import { creerMesureQualite } from './qualite';
import { creerSols, segmentsMurs } from './modeles/decor';
import { creerMateriaux } from './modeles/fusion';
import type { PlanMusee } from './types';

const plan = PLAN_LOUVRE;

describe('déplacements', () => {
  it('reconnaît les salles, les portes et le vide', () => {
    expect(zoneEn(plan, 0, 3.4)?.id).toBe('hall');
    expect(zoneEn(plan, 12, 0)?.id).toBe('galerie');
    expect(zoneEn(plan, 100, 100)).toBeNull();
    expect(estLibre(plan, 5, 0)).toBe(true); // porte hall → galerie
    expect(estLibre(plan, 5, 2)).toBe(false); // dans le mur
    expect(estLibre(plan, 0, -0.8)).toBe(false); // escalier en colimaçon
    expect(estLibre(plan, -3.2, 3)).toBe(false); // banque d'accueil
    expect(obstacles(plan).length).toBeGreaterThan(plan.obstacles.length);
    expect(obstacles(plan)).toBe(obstacles(plan)); // calculés une seule fois
  });

  it('glisse le long d’un mur au lieu de s’arrêter', () => {
    const contreMur = deplacer(plan, { x: 4.5, z: 2 }, 0.5, 0.3);
    expect(contreMur.x).toBe(4.5);
    expect(contreMur.z).toBeCloseTo(2.3);
    // Coincé dans un angle : on ne bouge pas.
    expect(deplacer(plan, { x: 4.6, z: 4.6 }, 0.1, 0.1)).toEqual({ x: 4.6, z: 4.6 });
  });

  it('contourne un obstacle rond plutôt que de le traverser', () => {
    const apres = deplacer(plan, { x: 0, z: 1.1 }, 0.05, -0.3);
    expect(Math.hypot(apres.x, apres.z + 0.8)).toBeGreaterThanOrEqual(1.5 + 0.35);
    expect(apres.x).toBeGreaterThan(0.05);
  });

  it('monte la rampe de l’escalier Daru', () => {
    expect(hauteurSol(plan, 0, 0)).toBe(0);
    expect(hauteurSol(plan, 0, -5.5)).toBe(0);
    expect(hauteurSol(plan, 0, -8.25)).toBeCloseTo(0.9);
    expect(hauteurSol(plan, 0, -12)).toBeCloseTo(1.8);
  });

  it('gère les étages et les rampes le long de l’axe x, qui montent ou descendent', () => {
    const etage: PlanMusee = {
      ...plan,
      zones: [
        { id: 'haut', nom: 'l’étage', rect: { x0: 0, z0: 0, x1: 10, z1: 10 }, hauteurMur: 4, couleurMur: 0, couleurSol: 0, altitude: 3 },
        {
          id: 'pente',
          nom: 'la rampe',
          rect: { x0: 10, z0: 0, x1: 20, z1: 10 },
          hauteurMur: 4,
          couleurMur: 0,
          couleurSol: 0,
          altitude: 3,
          rampe: { axe: 'x', de: 12, a: 18, hauteur: -3 },
        },
      ],
      portes: [{ zones: ['haut', 'pente'], rect: { x0: 9, z0: 4, x1: 11, z1: 6 } }],
    };
    expect(hauteurSol(etage, 5, 5)).toBe(3);
    expect(hauteurSol(etage, 11, 5)).toBe(3);
    expect(hauteurSol(etage, 15, 5)).toBeCloseTo(1.5);
    expect(hauteurSol(etage, 19, 5)).toBe(0);
    // Les murs partent du sol et montent jusqu'au plafond de l'étage ; un mur abaissé reste au-dessus du plancher.
    const murs = segmentsMurs(etage);
    expect(murs.every((m) => m.hauteur === 7 && m.base === 3)).toBe(true);
    expect(creerSols(etage, creerMateriaux()).solPierre.geometry.getAttribute('position').count).toBeGreaterThan(0);
  });

  it('trouve un chemin qui passe par les portes et contourne l’escalier', () => {
    const etapes = chemin(plan, { x: 0, z: 3.4 }, { x: 0, z: -8 });
    // Détour autour du colimaçon, puis la porte du Daru, puis l'arrivée.
    expect(etapes.length).toBeGreaterThanOrEqual(3);
    expect(etapes.at(-1)).toEqual({ x: 0, z: -8 });
    expect(etapes.every((p) => estLibre(plan, p.x, p.z))).toBe(true);

    const loin = chemin(plan, { x: 0, z: 3.4 }, { x: 27, z: 9 });
    expect(loin.length).toBeGreaterThanOrEqual(3);
    // Même salle et rien sur le trajet : directement à l'arrivée.
    expect(chemin(plan, { x: 8, z: 0 }, { x: 12, z: 0 })).toEqual([{ x: 12, z: 0 }]);
    // Hors du musée : on ne cherche pas de portes.
    expect(chemin(plan, { x: -30, z: 0 }, { x: -20, z: 0 })).toEqual([{ x: -20, z: 0 }]);
    expect(chemin(plan, { x: 12, z: 0 }, { x: 12, z: 0 })).toEqual([{ x: 12, z: 0 }]);
  });

  it('connaît les salles voisines', () => {
    expect(voisines(plan, 'hall').sort((a, b) => a.localeCompare(b))).toEqual(['cour', 'daru', 'galerie']);
    expect(voisines(plan, 'daru')).toEqual(['hall']);
  });

  it('lit ZQSD, WASD et les flèches', () => {
    expect(estToucheDeplacement('KeyW')).toBe(true);
    expect(estToucheDeplacement('ArrowLeft')).toBe(true);
    expect(estToucheDeplacement('KeyE')).toBe(false);
    expect(directionClavier(new Set())).toEqual({ x: 0, z: 0 });
    expect(directionClavier(new Set(['KeyW']))).toEqual({ x: 0, z: -1 });
    const diagonale = directionClavier(new Set(['ArrowDown', 'KeyD']));
    expect(diagonale.x).toBeCloseTo(Math.SQRT1_2);
    expect(diagonale.z).toBeCloseTo(Math.SQRT1_2);
    expect(directionClavier(new Set(['KeyA', 'KeyD']))).toEqual({ x: 0, z: 0 });
  });
});

describe('caméra', () => {
  it('se place au sud et en hauteur, à distance bornée', () => {
    const p = positionSpectateur({ x: 1, y: 0, z: 2 }, 10);
    expect(p.x).toBe(1);
    expect(p.y).toBeGreaterThan(7);
    expect(p.z).toBeGreaterThan(2);
    expect(bornerDistance(1)).toBe(DISTANCE_MIN);
    expect(bornerDistance(99)).toBe(DISTANCE_MAX);
  });

  it('suit en douceur et interpole les transitions', () => {
    const a = { x: 0, y: 0, z: 0 };
    const b = { x: 10, y: 0, z: 0 };
    const pas = amortir(a, b, 0.1);
    expect(pas.x).toBeGreaterThan(0);
    expect(pas.x).toBeLessThan(10);
    expect(adoucir(-1)).toBe(0);
    expect(adoucir(0.5)).toBe(0.5);
    expect(adoucir(2)).toBe(1);
    expect(interpoler(a, b, 0.25).x).toBe(2.5);
  });

  it('abaisse seulement les murs entre la caméra et le personnage', () => {
    const joueur = { x: 20, z: 0 };
    expect(murGenant({ x0: 8, z0: 3, x1: 40, z1: 3 }, joueur)).toBe(true);
    expect(murGenant({ x0: 8, z0: -3, x1: 40, z1: -3 }, joueur)).toBe(false); // derrière
    expect(murGenant({ x0: 40, z0: -8, x1: 40, z1: 8 }, joueur)).toBe(false); // nord-sud
    expect(murGenant({ x0: 80, z0: 3, x1: 90, z1: 3 }, joueur)).toBe(false); // trop loin
  });

  it('se met face à une œuvre, à hauteur des yeux', () => {
    const vue = vueOeuvre({ x: 0, z: 0, regard: 0 }, 2);
    expect(vue.position.z).toBeGreaterThan(0);
    expect(vue.position.y).toBeCloseTo(3.65);
    expect(vue.cible).toEqual({ x: 0, y: 3.35, z: 0 });
  });
});

describe('événements aléatoires', () => {
  it('rejoue la même suite avec la même graine', () => {
    const a = creerHasard(42);
    const b = creerHasard(42);
    const suite = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(suite);
    expect(suite.every((n) => n >= 0 && n < 1)).toBe(true);
    expect(creerHasard(7)()).not.toBe(suite[0]);
  });

  it('lance un événement à la fois, à intervalle borné, sans répéter le même', () => {
    const planif = creerPlanificateur(creerHasard(1), { min: 20, max: 40 });
    const debuts: { t: number; type: string }[] = [];
    let t = 0;
    for (let i = 0; i < 3000; i++) {
      t += 0.1;
      const debut = planif.avancer(0.1, false);
      if (debut) {
        expect(debuts.length === 0 || planif.actif === debut).toBe(true);
        debuts.push({ t, type: debut });
        // L'acteur met 5 s à faire son trajet.
        for (let k = 0; k < 50; k++) expect(planif.avancer(0.1, false)).toBeNull();
        t += 5;
        planif.terminer();
      }
    }
    expect(debuts.length).toBeGreaterThan(5);
    for (let i = 1; i < debuts.length; i++) {
      const ecart = debuts[i].t - debuts[i - 1].t - 5;
      expect(ecart).toBeGreaterThanOrEqual(19.9);
      expect(ecart).toBeLessThanOrEqual(40.2);
      expect(debuts[i].type).not.toBe(debuts[i - 1].type);
    }
    expect(new Set(debuts.map((d) => d.type))).toEqual(new Set(TYPES_EVENEMENTS));
  });

  it('se met en pause pendant l’inspection et coupe un événement trop long', () => {
    const planif = creerPlanificateur(() => 0, { min: 1, max: 1, dureeMax: 3 });
    expect(planif.avancer(10, true)).toBeNull();
    expect(planif.actif).toBeNull();
    expect(planif.avancer(1, false)).toBe('chat');
    expect(planif.avancer(4, false)).toBeNull(); // dépasse la durée max
    expect(planif.actif).toBeNull();
    planif.terminer(); // sans effet
    expect(planif.avancer(1, false)).toBe('deambulateur');
  });
});

describe('inspection d’une œuvre', () => {
  it('tourne dans tous les sens au glisser, avec de l’inertie', () => {
    const insp = creerInspection({ inertie: true, rotationAuto: false });
    insp.glisser(40, 0, 0.016);
    const apresGlisser = insp.orientation.clone();
    expect(apresGlisser.w).toBeLessThan(1);
    expect(insp.avancer(0.016)).toBe(false); // pas d'inertie tant qu'on tient
    insp.relacher();
    expect(insp.avancer(0.016)).toBe(true);
    expect(insp.orientation.equals(apresGlisser)).toBe(false);
    for (let i = 0; i < 400; i++) insp.avancer(0.05);
    expect(insp.avancer(0.05)).toBe(false); // l'inertie s'éteint

    insp.glisser(0, 30, 0.016); // autour d'un autre axe
    insp.glisser(0, 0, 0.016); // sans mouvement
    expect(Math.abs(insp.orientation.length() - 1)).toBeLessThan(1e-6);
  });

  it('sans inertie quand les animations sont réduites', () => {
    const insp = creerInspection({ inertie: false, rotationAuto: false });
    insp.glisser(40, 10, 0.016);
    insp.relacher();
    expect(insp.avancer(0.016)).toBe(false);
  });

  it('tourne seule autour de la verticale, en pause pendant un geste et juste après', () => {
    const insp = creerInspection({ inertie: false, rotationAuto: true });
    expect(insp.avancer(0.1)).toBe(true);
    expect(insp.orientation.y).toBeCloseTo(Math.sin((VITESSE_AUTO * 0.1) / 2));
    expect(insp.orientation.x).toBe(0);
    insp.glisser(20, 0, 0.016);
    expect(insp.avancer(0.1)).toBe(false); // on tient l'œuvre
    insp.relacher();
    const apresGeste = insp.orientation.clone();
    expect(insp.avancer(PAUSE_AUTO / 2)).toBe(false);
    expect(insp.orientation.equals(apresGeste)).toBe(true);
    insp.avancer(PAUSE_AUTO);
    expect(insp.avancer(0.1)).toBe(true); // elle repart
    insp.commande('gauche');
    expect(insp.avancer(0.1)).toBe(false); // le clavier aussi la met en pause
    insp.commande('recentrer');
    expect(insp.avancer(0.1)).toBe(true); // une nouvelle œuvre tourne tout de suite
  });

  it('obéit au clavier, zoome entre des bornes et se recentre', () => {
    const insp = creerInspection({ inertie: true, rotationAuto: false });
    for (const c of ['gauche', 'droite', 'haut', 'bas'] as const) {
      const avant = insp.orientation.clone();
      insp.commande(c);
      expect(insp.orientation.equals(avant)).toBe(false);
    }
    for (let i = 0; i < 20; i++) insp.commande('plus');
    expect(insp.distance).toBe(ZOOM_MIN);
    for (let i = 0; i < 20; i++) insp.commande('moins');
    expect(insp.distance).toBe(ZOOM_MAX);
    insp.commande('recentrer');
    expect(insp.distance).toBe(ZOOM_DEFAUT);
    expect(insp.orientation.w).toBe(1);
  });
});

describe('qualité automatique', () => {
  it('reste normale quand tout va bien', () => {
    const q = creerMesureQualite();
    for (let i = 0; i < 600; i++) q.image(1 / 60);
    expect(q.niveau).toBe('normal');
  });

  it('passe en léger après plusieurs secondes trop lentes, et y reste', () => {
    const q = creerMesureQualite(35, 4);
    for (let i = 0; i < 60; i++) q.image(1 / 20); // 3 s à 20 i/s
    expect(q.niveau).toBe('normal');
    q.image(2); // une image anormale ne compte pas
    q.image(0);
    for (let i = 0; i < 40; i++) q.image(1 / 20);
    expect(q.niveau).toBe('leger');
    for (let i = 0; i < 600; i++) q.image(1 / 60);
    expect(q.image(1 / 60)).toBe('leger');
  });
});
