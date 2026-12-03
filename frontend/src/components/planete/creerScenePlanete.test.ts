import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { orientationVers } from './orientation';

// jsdom n'a pas WebGL : on remplace uniquement le moteur de rendu.
const rendu = vi.hoisted(() => ({
  boucle: null as null | (() => void),
  scene: null as null | { children: unknown[] },
  camera: null as null | { position: { length(): number } },
  setSize: null as null | ((l: number, h: number, s?: boolean) => void),
  dispose: null as null | (() => void),
}));

vi.mock('three', async (importOriginal) => {
  const original = await importOriginal<typeof import('three')>();
  class FauxRenderer {
    domElement = document.createElement('canvas');
    setPixelRatio = vi.fn();
    setClearColor = vi.fn();
    setSize = vi.fn();
    dispose = vi.fn();
    forceContextLoss = vi.fn();
    constructor() {
      rendu.setSize = this.setSize;
      rendu.dispose = this.dispose;
    }
    setAnimationLoop(cb: (() => void) | null) {
      rendu.boucle = cb;
    }
    render(scene: { children: unknown[] }, camera: { position: { length(): number } }) {
      rendu.scene = scene;
      rendu.camera = camera;
    }
  }
  return { ...original, WebGLRenderer: FauxRenderer };
});

import { creerScenePlanete } from './creerPlanete';

/** Fait tourner la boucle d'animation `n` fois (0,1 s par image). */
function images(n: number) {
  for (let i = 0; i < n; i++) rendu.boucle?.();
}

function planete(): THREE.Mesh {
  const mesh = rendu.scene?.children.find(
    (o): o is THREE.Mesh => o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial).vertexColors,
  );
  if (!mesh) throw new Error('planète absente');
  return mesh;
}

function mouvementReduit(actif: boolean) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: actif }));
}

function pointeur(cible: HTMLElement, type: string, x: number, y: number) {
  cible.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y }));
}

describe('scène de la planète', { timeout: 20_000 }, () => {
  let conteneur: HTMLDivElement;

  beforeEach(() => {
    conteneur = document.createElement('div');
    document.body.appendChild(conteneur);
    vi.spyOn(THREE.Clock.prototype, 'getDelta').mockReturnValue(0.1);
  });

  afterEach(() => {
    conteneur.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    rendu.boucle = null;
  });

  it('monte un canvas décoratif et fait tourner la planète toute seule', () => {
    mouvementReduit(false);
    const scene = creerScenePlanete(conteneur);
    const canvas = conteneur.querySelector('canvas');
    expect(canvas?.getAttribute('aria-hidden')).toBe('true');

    images(1);
    const avant = planete().rotation.y;
    images(3);
    expect(planete().rotation.y).toBeGreaterThan(avant);

    scene.rotationAuto(false);
    const arretee = planete().rotation.y;
    images(3);
    expect(planete().rotation.y).toBe(arretee);
    scene.dispose();
  });

  it('va vers un continent puis s’y arrête', () => {
    mouvementReduit(false);
    const scene = creerScenePlanete(conteneur);
    images(1);
    scene.allerVers(20, 10);
    images(120);
    const vise = orientationVers(20, 10);
    const r = planete().rotation;
    expect(r.x).toBeCloseTo(vise.x);
    expect(Math.cos(r.y - vise.y)).toBeCloseTo(1);

    // Arrivée : la planète ne repart pas toute seule.
    images(5);
    expect(planete().rotation.x).toBeCloseTo(vise.x);

    scene.tourner(0, 20);
    images(120);
    expect(planete().rotation.x).toBeCloseTo(vise.x + THREE.MathUtils.degToRad(20));

    // Relancer la rotation automatique abandonne la cible.
    scene.tourner(90, 0);
    scene.rotationAuto(true);
    const y = planete().rotation.y;
    images(1);
    expect(planete().rotation.y).toBeCloseTo(y + 0.012);
    scene.dispose();
  });

  it('se tourne au glisser, ce qui annule la cible', () => {
    mouvementReduit(false);
    const onRotationManuelle = vi.fn();
    const scene = creerScenePlanete(conteneur, { onRotationManuelle });
    const canvas = conteneur.querySelector('canvas')!;
    images(1);
    scene.allerVers(100, 0);

    pointeur(canvas, 'pointermove', 50, 0); // sans appui : ignoré
    pointeur(canvas, 'pointerdown', 0, 0);
    expect(onRotationManuelle).not.toHaveBeenCalled(); // un simple clic ne compte pas
    const y0 = planete().rotation.y;
    pointeur(canvas, 'pointermove', 50, 1000);
    expect(onRotationManuelle).toHaveBeenCalled();
    expect(planete().rotation.y).toBeCloseTo(y0 + 0.4);
    expect(planete().rotation.x).toBeCloseTo(1.2);

    images(2); // ni cible ni rotation auto pendant le glisser
    expect(planete().rotation.y).toBeCloseTo(y0 + 0.4);
    pointeur(canvas, 'pointerup', 50, 1000);
    pointeur(canvas, 'pointercancel', 50, 1000);
    scene.dispose();
  });

  it('se redimensionne et libère ses ressources', () => {
    mouvementReduit(false);
    const scene = creerScenePlanete(conteneur);
    scene.redimensionner(0, 100);
    expect(rendu.setSize).not.toHaveBeenCalled();
    scene.redimensionner(800, 400);
    expect(rendu.setSize).toHaveBeenCalledWith(800, 400, false);
    images(1);
    const distancePaysage = rendu.camera!.position.length();

    // En portrait (mobile), la caméra recule pour garder la planète entière.
    scene.redimensionner(400, 800);
    images(1);
    expect(rendu.camera!.position.length()).toBeCloseTo(distancePaysage * 2);

    scene.dispose();
    expect(rendu.boucle).toBeNull();
    expect(rendu.dispose).toHaveBeenCalled();
    expect(conteneur.querySelector('canvas')).toBeNull();
  });

  it('se place sans animation quand le mouvement est réduit', () => {
    mouvementReduit(true);
    const scene = creerScenePlanete(conteneur);
    images(1);
    const y = planete().rotation.y;
    scene.rotationAuto(true); // refusé : préférence de l'utilisateur
    images(3);
    expect(planete().rotation.y).toBe(y);

    scene.allerVers(-60, -20);
    const vise = orientationVers(-60, -20);
    expect(planete().rotation.y).toBeCloseTo(vise.y);
    expect(planete().rotation.x).toBeCloseTo(vise.x);
    scene.dispose();
  });
});
