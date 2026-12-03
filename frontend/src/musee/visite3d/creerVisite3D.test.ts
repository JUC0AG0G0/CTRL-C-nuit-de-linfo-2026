import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { explorerLUnivers } from '../salles/explorer-l-univers';
import { construirePlan } from './plan';

const rendu = vi.hoisted(() => ({
  boucle: null as null | (() => void),
  camera: null as null | THREE.PerspectiveCamera,
  scene: null as null | THREE.Scene,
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
    render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
      rendu.scene = scene;
      rendu.camera = camera;
    }
  }
  // Horloge pilotée : 0,1 s par image.
  class FausseHorloge {
    getDelta() {
      return 0.1;
    }
  }
  return { ...original, WebGLRenderer: FauxRenderer, Clock: FausseHorloge };
});

import { HAUTEUR_YEUX, creerTableau, creerVisite3D } from './creerVisite3D';

const plan = construirePlan([{ config: explorerLUnivers, oeuvres: explorerLUnivers.oeuvres, largeur: 12, profondeur: 10 }]);
// Sans piédestaux : rien ne cache les tableaux.
const planVide = construirePlan([
  { config: { ...explorerLUnivers, objets3D: [] }, oeuvres: explorerLUnivers.oeuvres, largeur: 12, profondeur: 10 },
]);

function images(n: number) {
  for (let i = 0; i < n; i++) rendu.boucle?.();
}

function monter(options = {}, p = plan) {
  const conteneur = document.createElement('div');
  document.body.append(conteneur);
  const onCible = vi.fn();
  const onPiece = vi.fn();
  const visite = creerVisite3D(conteneur, p, { onCible, onPiece, ...options });
  visite.redimensionner(400, 300);
  images(1);
  return { conteneur, visite, onCible, onPiece };
}

describe('creerTableau', () => {
  it('place un tableau cliquable avec une toile unie sans canvas 2D', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const g = creerTableau({ slug: 's', titre: 'T', annee: null, x: 1, z: 2, rotationY: 0.5 });
    expect(g.userData.slug).toBe('s');
    expect(g.position.toArray()).toEqual([1, 1.7, 2]);
    expect(g.rotation.y).toBe(0.5);
    const toile = g.children[1] as THREE.Mesh;
    expect((toile.material as THREE.MeshStandardMaterial).map).toBeNull();
    vi.restoreAllMocks();
  });
});

describe('creerVisite3D', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    rendu.boucle = null;
  });

  it('place le visiteur au départ, dans la première salle', () => {
    const { onPiece } = monter();
    expect(rendu.camera?.position.toArray()).toEqual([plan.depart.x, HAUTEUR_YEUX, plan.depart.z]);
    expect(onPiece).toHaveBeenCalledWith('explorer-l-univers');
    expect(rendu.camera?.aspect).toBeCloseTo(4 / 3);
  });

  it('avance avec les flèches et bute contre les murs', () => {
    const { visite } = monter();
    expect(visite.touche('KeyP', true)).toBe(false);
    expect(visite.touche('ArrowUp', true)).toBe(true);
    images(1);
    // Regard vers l'est : 0,3 m par image.
    expect(rendu.camera?.position.x).toBeCloseTo(plan.depart.x + 0.3);
    images(60);
    // Le mur est (x = 12) arrête le visiteur.
    const x = rendu.camera?.position.x ?? 0;
    expect(x).toBeLessThanOrEqual(12 - 0.3);
    expect(x).toBeGreaterThan(11.5);
    visite.touche('ArrowUp', false);
    images(2);
    expect(rendu.camera?.position.x).toBe(x);

    visite.touche('KeyA', true);
    images(40);
    // Mur nord à z = -5 : le visiteur s'arrête avant.
    expect(rendu.camera?.position.z).toBeGreaterThan(-5);
    expect(rendu.camera?.position.z).toBeLessThan(-4.5);
    visite.relacher();
    const z = rendu.camera?.position.z;
    images(2);
    expect(rendu.camera?.position.z).toBe(z);
  });

  it("signale l'œuvre visée et la retrouve sous le pointeur", () => {
    const { visite, onCible } = monter({}, planVide);
    const tableau = planVide.tableaux[0];
    const cible = new THREE.Vector3(tableau.x, 1.7, tableau.z);
    // On tourne le regard vers le premier tableau.
    const dx = cible.x - plan.depart.x;
    const dz = cible.z - plan.depart.z;
    const angle = Math.atan2(-dx, -dz);
    const tangage = Math.atan2(1.7 - HAUTEUR_YEUX, Math.hypot(dx, dz));
    visite.regarder((plan.depart.angle - angle) / 0.0025, -tangage / 0.0025);
    images(1);
    expect(onCible).toHaveBeenLastCalledWith(tableau.slug);
    expect(visite.viser(0, 0)).toBe(tableau.slug);
    expect(visite.viser(0, -0.99)).toBeNull();
    visite.regarder(1000, 0);
    images(1);
    expect(onCible).toHaveBeenLastCalledWith(null);
  });

  it('une pression brève fait quand même un pas', () => {
    const { visite } = monter();
    visite.touche('ArrowUp', true);
    visite.touche('ArrowUp', false);
    images(1);
    expect(rendu.camera?.position.x).toBeCloseTo(plan.depart.x + 0.3);
    images(2);
    expect(rendu.camera?.position.x).toBeCloseTo(plan.depart.x + 0.3);
  });

  it('fait tourner les sculptures sauf en mouvement réduit', () => {
    monter();
    const slug = plan.piedestaux[0].slug;
    const sculpture = () => rendu.scene?.getObjectsByProperty('name', slug).find((o) => o.userData.oeuvre) as THREE.Object3D;
    const avant = sculpture().rotation.y;
    images(1);
    expect(sculpture().rotation.y).toBeGreaterThan(avant);
    document.body.innerHTML = '';
    monter({ mouvementReduit: true });
    const fixe = sculpture().rotation.y;
    images(3);
    expect(sculpture().rotation.y).toBe(fixe);
  });

  it('ignore une taille nulle et libère tout au démontage', () => {
    const { visite, conteneur } = monter();
    visite.redimensionner(0, 10);
    expect(rendu.camera?.aspect).toBeCloseTo(4 / 3);
    visite.dispose();
    expect(rendu.boucle).toBeNull();
    expect(conteneur.querySelector('canvas')).toBeNull();
  });
});
