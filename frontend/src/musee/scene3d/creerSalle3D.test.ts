import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Forme3D, PlacementObjet3D } from '../types';

// jsdom n'a pas WebGL : on remplace uniquement le moteur de rendu.
const rendu = vi.hoisted(() => ({
  boucle: null as null | (() => void),
  scene: null as null | THREE.Scene,
  camera: null as null | THREE.Camera,
}));

vi.mock('three', async (importOriginal) => {
  const original = await importOriginal<typeof import('three')>();
  class FauxRenderer {
    domElement = document.createElement('canvas');
    setPixelRatio = vi.fn();
    setSize = vi.fn();
    dispose = vi.fn();
    setAnimationLoop(cb: (() => void) | null) {
      rendu.boucle = cb;
    }
    render(scene: THREE.Scene, camera: THREE.Camera) {
      rendu.scene = scene;
      rendu.camera = camera;
    }
  }
  return { ...original, WebGLRenderer: FauxRenderer };
});

import { HAUTEUR_PIEDESTAL, creerGeometrie, creerPiedestal, creerSalle3D, pointeurNormalise, slugTouche } from './creerSalle3D';

const OBJETS: PlacementObjet3D[] = [
  { slug: 'a', forme: 'sphere', couleur: 0xff0000, position: [0, 0] },
  { slug: 'b', forme: 'cube', couleur: 0x00ff00, position: [4, 0] },
];

/** Canvas de 200×100 px placé en (0, 0). */
function canvasDe(conteneur: HTMLElement) {
  const canvas = conteneur.querySelector('canvas');
  if (!canvas) throw new Error('canvas absent');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect;
  return canvas;
}

function pointeur(canvas: HTMLCanvasElement, type: string, x: number, y: number) {
  const e = new Event(type) as Event & { clientX: number; clientY: number };
  Object.assign(e, { clientX: x, clientY: y });
  canvas.dispatchEvent(e);
}

/** Coordonnées écran du centre de l'œuvre `slug`. */
function ecranDe(slug: string): [number, number] {
  const mesh = rendu.scene?.getObjectByName(slug);
  if (!mesh || !rendu.camera) throw new Error('scène non rendue');
  const p = mesh.getWorldPosition(new THREE.Vector3()).project(rendu.camera);
  return [((p.x + 1) / 2) * 200, ((1 - p.y) / 2) * 100];
}

describe('fonctions pures de la salle 3D', () => {
  it.each<Forme3D>(['sphere', 'cube', 'tore', 'cone', 'cylindre', 'icosaedre'])('crée la forme %s', (forme) => {
    const g = creerGeometrie(forme);
    expect(g).toBeInstanceOf(THREE.BufferGeometry);
    expect(g.getAttribute('position').count).toBeGreaterThan(0);
  });

  it("pose l'œuvre sur son piédestal avec son slug", () => {
    const groupe = creerPiedestal({ slug: 'x', forme: 'tore', couleur: 0x123456, position: [2, -1] });
    expect(groupe.position.toArray()).toEqual([2, 0, -1]);
    const oeuvre = groupe.getObjectByName('x') as THREE.Mesh;
    expect(oeuvre.position.y).toBeGreaterThan(HAUTEUR_PIEDESTAL);
    expect((oeuvre.material as THREE.MeshStandardMaterial).color.getHex()).toBe(0x123456);
    expect(groupe.children.every((c) => c.userData.slug === 'x')).toBe(true);
  });

  it("retrouve le slug d'un objet touché ou de ses parents", () => {
    const parent = new THREE.Group();
    parent.userData.slug = 'p';
    const enfant = new THREE.Object3D();
    parent.add(enfant);
    const anonyme = new THREE.Object3D();
    const touche = (object: THREE.Object3D) => ({ object }) as THREE.Intersection;
    expect(slugTouche([touche(anonyme), touche(enfant)])).toBe('p');
    expect(slugTouche([touche(anonyme)])).toBeNull();
    expect(slugTouche([])).toBeNull();
  });

  it('normalise les coordonnées du pointeur', () => {
    const rect = { left: 10, top: 20, width: 100, height: 50 };
    expect(pointeurNormalise(60, 45, rect).toArray()).toEqual([0, 0]);
    expect(pointeurNormalise(10, 20, rect).toArray()).toEqual([-1, 1]);
  });
});

describe('creerSalle3D', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    rendu.boucle = null;
  });

  function monter(options: { mouvementReduit?: boolean } = {}) {
    const conteneur = document.createElement('div');
    document.body.append(conteneur);
    const onSelection = vi.fn();
    const salle = creerSalle3D(conteneur, OBJETS, { onSelection, ...options });
    salle.redimensionner(200, 100);
    rendu.boucle?.();
    return { conteneur, salle, onSelection, canvas: canvasDe(conteneur) };
  }

  it('sélectionne une œuvre au clic, pas après un glissement ni dans le vide', () => {
    const { canvas, onSelection } = monter();
    const [x, y] = ecranDe('a');
    pointeur(canvas, 'pointerdown', x, y);
    pointeur(canvas, 'pointerup', x, y);
    expect(onSelection).toHaveBeenCalledWith('a');

    pointeur(canvas, 'pointerdown', x - 50, y);
    pointeur(canvas, 'pointerup', x, y);
    pointeur(canvas, 'pointerup', x, y);
    pointeur(canvas, 'pointerdown', 1, 1);
    pointeur(canvas, 'pointerup', 1, 1);
    expect(onSelection).toHaveBeenCalledTimes(1);
  });

  it('met en valeur une œuvre survolée ou surlignée', () => {
    const { canvas, salle } = monter();
    const a = rendu.scene?.getObjectByName('a') as THREE.Mesh;
    const b = rendu.scene?.getObjectByName('b') as THREE.Mesh;
    pointeur(canvas, 'pointermove', ...ecranDe('a'));
    expect(canvas.style.cursor).toBe('pointer');
    rendu.boucle?.();
    expect(a.scale.x).toBeCloseTo(1.15);
    pointeur(canvas, 'pointermove', 1, 1);
    expect(canvas.style.cursor).toBe('default');
    salle.surligner('b');
    rendu.boucle?.();
    expect(a.scale.x).toBe(1);
    expect(b.scale.x).toBeCloseTo(1.15);
  });

  it('ne fait pas tourner les œuvres en mouvement réduit', () => {
    monter({ mouvementReduit: true });
    const a = rendu.scene?.getObjectByName('a') as THREE.Mesh;
    rendu.boucle?.();
    expect(a.rotation.y).toBe(0);
  });

  it('ignore une taille nulle et libère les ressources', () => {
    const { conteneur, salle } = monter();
    const camera = rendu.camera as THREE.PerspectiveCamera;
    salle.redimensionner(0, 100);
    expect(camera.aspect).toBe(2);
    salle.dispose();
    expect(rendu.boucle).toBeNull();
    expect(conteneur.querySelector('canvas')).toBeNull();
  });
});
