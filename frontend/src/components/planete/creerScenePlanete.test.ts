import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { positionCarte } from './implantation';
import { SURPRISES } from './surprises';
import { versVecteur } from './relief';
import { MUSEES } from './musees';
import { orientationVers } from './orientation';

// jsdom n'a pas WebGL : on remplace uniquement le moteur de rendu.
const rendu = vi.hoisted(() => ({
  boucle: null as null | (() => void),
  scene: null as null | { children: unknown[] },
  camera: null as null | THREE.PerspectiveCamera,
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
    render(scene: { children: unknown[] }, camera: THREE.PerspectiveCamera) {
      rendu.scene = scene;
      rendu.camera = camera;
    }
  }
  return { ...original, WebGLRenderer: FauxRenderer };
});

import { POSITION_CAMERA, creerScenePlanete } from './creerPlanete';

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

function maquette(id: string): THREE.Object3D {
  const objet = (rendu.scene as unknown as THREE.Scene).getObjectByName(`musee-${id}`);
  if (!objet) throw new Error(`maquette ${id} absente`);
  return objet;
}

/** Position à l'écran (px, dans un canvas 800 × 600) du centre d'une maquette. */
function surEcran(id: string): { x: number; y: number } {
  const scene = rendu.scene as unknown as THREE.Scene;
  scene.updateMatrixWorld();
  const zone = maquette(id).children.find((o) => o.userData.museeId === id)!;
  const v = zone.getWorldPosition(new THREE.Vector3()).project(rendu.camera!);
  return { x: ((v.x + 1) / 2) * 800, y: ((1 - v.y) / 2) * 600 };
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

  it('anime les objets en orbite et arrête la boucle en pause ou hors écran', () => {
    mouvementReduit(false);
    const scene = creerScenePlanete(conteneur);
    images(1);
    const espace = rendu.scene as unknown as THREE.Scene;
    const satellite = espace.getObjectByName('satellite')!;
    const fusee = espace.getObjectByName('fusee')!;
    expect(espace.getObjectByName('soleil')).toBeTruthy();
    const avant = satellite.position.clone();
    const departFusee = fusee.position.clone();
    images(3);
    expect(satellite.position.equals(avant)).toBe(false);
    expect(fusee.position.equals(departFusee)).toBe(false);
    scene.animationsActives(false);
    expect(rendu.boucle).toBeNull();
    scene.animationsActives(true);
    const cache = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rendu.boucle).toBeNull();
    cache.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rendu.boucle).toBeTypeOf('function');
    scene.dispose();
  });

  it('signale la perte de WebGL et coupe la boucle', () => {
    mouvementReduit(false);
    const onContextePerdu = vi.fn();
    const scene = creerScenePlanete(conteneur, { onContextePerdu });
    conteneur.querySelector('canvas')?.dispatchEvent(new Event('webglcontextlost'));
    expect(onContextePerdu).toHaveBeenCalledOnce();
    expect(rendu.boucle).toBeNull();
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
    // Un peu dézoomée : la planète garde de l'espace autour d'elle.
    expect(distancePaysage).toBeCloseTo(POSITION_CAMERA.length());
    expect(distancePaysage).toBeGreaterThan(4);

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

  it('déclenche les surprises depuis l’eau, sans réaction sur les terres ni au glisser', () => {
    mouvementReduit(true);
    const onSurprise = vi.fn();
    const scene = creerScenePlanete(conteneur, { onSurprise });
    const canvas = conteneur.querySelector('canvas')!;
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 800, height: 600,
    } as DOMRect);
    scene.redimensionner(800, 600);

    function viser(lon: number, lat: number) {
      scene.allerVers(lon, lat);
      planete().updateMatrixWorld(true);
      const point = planete().localToWorld(versVecteur(lon, lat)).project(rendu.camera!);
      return { x: (point.x + 1) * 400, y: (1 - point.y) * 300 };
    }
    const decor = rendu.scene as unknown as THREE.Scene;
    for (const id of ['kraken', 'baleine'] as const) {
      const creature = decor.getObjectByName(id)!;
      expect(creature.visible).toBe(false);
      const [lon, lat] = SURPRISES[id].position;
      const { x, y } = viser(lon, lat);
      pointeur(canvas, 'pointerdown', x, y);
      pointeur(canvas, 'pointerup', x, y);
      expect(onSurprise).toHaveBeenLastCalledWith(id, expect.any(Array));
      const [clicLon, clicLat] = onSurprise.mock.lastCall![1] as [number, number];
      expect(clicLon).toBeCloseTo(lon, 0);
      expect(clicLat).toBeCloseTo(lat, 0);
      scene.revelerSurprise(id);
      expect(creature.visible).toBe(true);
      scene.revelerSurprise(null);
      expect(creature.visible).toBe(false);
    }
    const terre = viser(20, 10);
    pointeur(canvas, 'pointerdown', terre.x, terre.y);
    pointeur(canvas, 'pointerup', terre.x, terre.y);
    const mer = viser(...SURPRISES.kraken.position);
    pointeur(canvas, 'pointerdown', mer.x, mer.y);
    pointeur(canvas, 'pointermove', mer.x + 20, mer.y);
    pointeur(canvas, 'pointerup', mer.x + 20, mer.y);
    expect(onSurprise).toHaveBeenCalledTimes(2);
    scene.dispose();
  });

  it('fait sortir la créature à l’endroit cliqué, sans tourner la planète', () => {
    mouvementReduit(true);
    const scene = creerScenePlanete(conteneur);
    const decor = rendu.scene as unknown as THREE.Scene;
    const baleine = decor.getObjectByName('baleine')!;
    const rotation = planete().rotation.clone();
    scene.revelerSurprise('baleine', [-30, 40]);
    expect(baleine.visible).toBe(true);
    expect(baleine.position.clone().normalize().distanceTo(versVecteur(-30, 40))).toBeLessThan(1e-6);
    expect(planete().rotation.equals(rotation)).toBe(true);
    scene.revelerSurprise('kraken', [170, -5]);
    const kraken = decor.getObjectByName('kraken')!;
    expect(kraken.position.clone().normalize().distanceTo(versVecteur(170, -5))).toBeLessThan(1e-6);
    expect(baleine.visible).toBe(false);
    scene.dispose();
  });

  it('fait émerger le kraken en plusieurs images', () => {
    mouvementReduit(false);
    const scene = creerScenePlanete(conteneur);
    images(1);
    const decor = rendu.scene as unknown as THREE.Scene;
    const kraken = decor.getObjectByName('kraken')!;
    scene.revelerSurprise('kraken');
    const depart = kraken.position.length();
    expect(depart).toBeLessThan(0.9);
    images(4);
    expect(kraken.position.length()).toBeGreaterThan(depart);
    expect(kraken.position.length()).toBeLessThan(0.98);
    images(8);
    expect(kraken.position.length()).toBeGreaterThan(0.98);
    scene.dispose();
  });

  it('montre l’astronaute sur la Lune à l’ouverture du message', () => {
    mouvementReduit(true);
    const scene = creerScenePlanete(conteneur);
    scene.redimensionner(390, 844);
    const decor = rendu.scene as unknown as THREE.Scene;
    const lune = decor.getObjectByName('lune')!;
    const astronaute = decor.getObjectByName('astronaute-lunaire')!;
    expect(lune.getObjectByName('astronaute-lunaire')).toBe(astronaute);
    expect(astronaute.visible).toBe(false);
    const positionEcran = lune.position.clone().project(rendu.camera!);
    expect(positionEcran.x).toBeCloseTo(0.76);
    expect(positionEcran.y).toBeCloseTo(0.30);
    scene.revelerSurprise('astronaute');
    expect(astronaute.visible).toBe(true);
    scene.revelerSurprise(null);
    expect(astronaute.visible).toBe(false);
    scene.revelerSurprise('kraken');
    expect(decor.getObjectByName('kraken')?.position.length()).toBeCloseTo(1);
    scene.dispose();
  });

  it('fait flotter la Lune quand les animations tournent', () => {
    mouvementReduit(false);
    const scene = creerScenePlanete(conteneur);
    images(1);
    const corps = (rendu.scene as unknown as THREE.Scene).getObjectByName('corps-lunaire')!;
    const depart = corps.position.y;
    images(5);
    expect(corps.position.y).not.toBe(depart);
    expect(Math.abs(corps.position.y)).toBeLessThan(0.08);
    scene.dispose();
  });

  it('plonge vers un musée en zoomant, même si les animations sont en pause', () => {
    mouvementReduit(false);
    const scene = creerScenePlanete(conteneur);
    images(1);
    scene.animationsActives(false);
    scene.animationsActives(true);
    scene.plongerVers(2.3, 48.9);
    expect(rendu.boucle).not.toBeNull();
    images(5);
    const zoomMilieu = rendu.camera!.zoom;
    expect(zoomMilieu).toBeGreaterThan(1);
    images(20);
    expect(rendu.camera!.zoom).toBeCloseTo(4);
    images(2); // plongeon terminé : le zoom ne bouge plus
    expect(rendu.camera!.zoom).toBeCloseTo(4);
    scene.dispose();
  });

  it('plonge d’un coup quand les animations sont réduites', () => {
    mouvementReduit(true);
    const scene = creerScenePlanete(conteneur);
    images(1);
    scene.plongerVers(2.3, 48.9);
    images(1);
    expect(rendu.camera!.zoom).toBeCloseTo(4);
    scene.dispose();
  });

  it('au retour d’un musée, part zoomée dessus puis recule jusqu’à la planète entière', () => {
    mouvementReduit(false);
    const scene = creerScenePlanete(conteneur);
    images(1);
    scene.emergerDe(2.3, 48.9);
    expect(rendu.camera!.zoom).toBeCloseTo(4);
    expect(rendu.boucle).not.toBeNull();
    images(5);
    expect(rendu.camera!.zoom).toBeLessThan(4);
    expect(rendu.camera!.zoom).toBeGreaterThan(1);
    images(30);
    expect(rendu.camera!.zoom).toBeCloseTo(1);
    // Fini : la planète reprend sa vie normale.
    expect(rendu.boucle).not.toBeNull();
    scene.dispose();
  });

  it('recule d’un coup quand les animations sont réduites', () => {
    mouvementReduit(true);
    const scene = creerScenePlanete(conteneur);
    images(1);
    scene.emergerDe(2.3, 48.9);
    expect(rendu.camera!.zoom).toBeCloseTo(1);
    scene.dispose();
  });

  describe('musées', () => {
    function preparer(reduit: boolean) {
      mouvementReduit(reduit);
      const onMusee = vi.fn();
      const scene = creerScenePlanete(conteneur, { onMusee });
      const canvas = conteneur.querySelector('canvas')!;
      vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        top: 0,
        width: 800,
        height: 600,
      } as DOMRect);
      scene.redimensionner(800, 600);
      const louvre = MUSEES.find((m) => m.id === 'louvre')!;
      scene.allerVers(...positionCarte(louvre));
      images(reduit ? 1 : 120);
      return { scene, canvas, onMusee };
    }

    it('pose une maquette par musée sur la planète', () => {
      const { scene } = preparer(true);
      for (const m of MUSEES) {
        const objet = maquette(m.id);
        expect(objet.parent?.parent).toBe(planete());
        expect(objet.position.length()).toBeGreaterThan(1);
        expect((objet.children[0] as THREE.Mesh).geometry.getAttribute('color').count).toBeGreaterThan(0);
      }
      scene.dispose();
    });

    it('fait évoluer le ciel, la couronne solaire et l’atmosphère uniquement pendant la lecture', () => {
      const { scene } = preparer(false);
      const decor = rendu.scene as unknown as THREE.Scene;
      const etoiles = decor.getObjectByName('etoiles')!;
      const couronne = decor.getObjectByName('couronne-solaire') as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
      const atmosphere = decor.getObjectByName('atmosphere') as THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
      const angleInitial = etoiles.rotation.y;
      const tempsInitial = couronne.material.uniforms.temps.value;
      const intensiteInitiale = atmosphere.material.uniforms.intensite.value;
      images(3);
      expect(etoiles.rotation.y).toBeGreaterThan(angleInitial);
      expect(couronne.material.uniforms.temps.value).toBeGreaterThan(tempsInitial);
      expect(atmosphere.material.uniforms.intensite.value).not.toBe(intensiteInitiale);
      scene.animationsActives(false);
      const angleEnPause = etoiles.rotation.y;
      images(3);
      expect(etoiles.rotation.y).toBe(angleEnPause);
      scene.dispose();
    });

    it('ouvre le musée cliqué', () => {
      const { scene, canvas, onMusee } = preparer(true);
      const { x, y } = surEcran('louvre');
      pointeur(canvas, 'pointerdown', x, y);
      pointeur(canvas, 'pointerup', x + 2, y + 2); // petit tremblement : reste un clic
      expect(onMusee).toHaveBeenCalledWith('louvre');
      scene.dispose();
    });

    it('ignore le vide, les glisser et les musées cachés derrière la planète', () => {
      const { scene, canvas, onMusee } = preparer(true);
      pointeur(canvas, 'pointerdown', 5, 5);
      pointeur(canvas, 'pointerup', 5, 5);

      const { x, y } = surEcran('louvre');
      pointeur(canvas, 'pointerdown', x, y);
      pointeur(canvas, 'pointermove', x + 80, y);
      pointeur(canvas, 'pointerup', x + 80, y);

      // Pacifique face à nous : le Louvre est derrière la planète.
      scene.allerVers(-160, -20);
      images(1);
      const cache = surEcran('louvre');
      pointeur(canvas, 'pointerdown', cache.x, cache.y);
      pointeur(canvas, 'pointerup', cache.x, cache.y);
      expect(onMusee).not.toHaveBeenCalled();
      scene.dispose();
    });

    it('éclaire le musée survolé sans déplacer son socle et affiche une main', () => {
      const { scene, canvas } = preparer(true);
      const objet = maquette('louvre');
      const echelle = objet.scale.x;
      const halo = objet.children.find((o) => (o as THREE.Mesh).geometry instanceof THREE.CircleGeometry) as THREE.Mesh<
        THREE.CircleGeometry, THREE.MeshBasicMaterial>;
      const luminosite = halo.material.opacity;
      const { x, y } = surEcran('louvre');
      pointeur(canvas, 'pointermove', x, y);
      images(1);
      expect(canvas.style.cursor).toBe('pointer');
      expect(objet.scale.x).toBe(echelle);
      expect(halo.material.opacity).toBeGreaterThan(luminosite);

      pointeur(canvas, 'pointermove', 5, 5);
      images(1);
      expect(canvas.style.cursor).toBe('grab');
      expect(maquette('louvre').scale.x).toBeCloseTo(echelle);
      scene.dispose();
    });

    it('fait pulser le halo, sauf si les animations sont réduites', () => {
      const halo = () =>
        (maquette('louvre').children.find((o) => (o as THREE.Mesh).geometry instanceof THREE.CircleGeometry) as THREE.Mesh<
          THREE.CircleGeometry,
          THREE.MeshBasicMaterial
        >).material.opacity;

      const anime = preparer(false);
      const a = halo();
      images(3);
      expect(halo()).not.toBeCloseTo(a);
      anime.scene.dispose();
      conteneur.replaceChildren();

      const fixe = preparer(true);
      const b = halo();
      images(3);
      expect(halo()).toBe(b);
      fixe.scene.dispose();
    });
  });
});

