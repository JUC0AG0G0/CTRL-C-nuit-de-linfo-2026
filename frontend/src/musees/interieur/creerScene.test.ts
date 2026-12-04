import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MUSEE_LOUVRE } from '../louvre/musee';
import { MUSEE_METROPOLITAN } from '../metropolitan/musee';
import { PLAN_LOUVRE } from '../louvre/plan';
import { PLAN_MASP } from '../masp/plan';
import { MUSEE_MASP } from '../masp/musee';
import { MUR_BAS, segmentsMurs } from './modeles/decor';

// jsdom n'a pas WebGL : on remplace uniquement le moteur de rendu.
const rendu = vi.hoisted(() => ({
  boucle: null as null | (() => void),
  scenes: [] as unknown[],
  cameras: [] as THREE.Camera[],
  camera: null as null | THREE.PerspectiveCamera,
  setPixelRatio: null as null | ReturnType<typeof vi.fn>,
  dispose: null as null | ReturnType<typeof vi.fn>,
}));

vi.mock('three', async (importOriginal) => {
  const original = await importOriginal<typeof import('three')>();
  class FauxRenderer {
    domElement = document.createElement('canvas');
    autoClear = true;
    setPixelRatio = vi.fn();
    setClearColor = vi.fn();
    setSize = vi.fn();
    clear = vi.fn();
    clearDepth = vi.fn();
    dispose = vi.fn();
    forceContextLoss = vi.fn();
    constructor() {
      rendu.setPixelRatio = this.setPixelRatio;
      rendu.dispose = this.dispose;
    }
    setAnimationLoop(cb: (() => void) | null) {
      rendu.boucle = cb;
    }
    render(scene: unknown, camera: THREE.PerspectiveCamera) {
      rendu.scenes.push(scene);
      rendu.cameras.push(camera);
      if (camera instanceof original.PerspectiveCamera && rendu.scenes.length > 0) rendu.camera ??= camera;
    }
  }
  return { ...original, WebGLRenderer: FauxRenderer };
});

import { type OptionsSceneMusee, creerSceneMusee } from './creerScene';

/** Fait tourner la boucle `n` fois (0,1 s par image). */
function images(n: number) {
  for (let i = 0; i < n; i++) rendu.boucle?.();
}

function sceneMusee(): THREE.Scene {
  const s = rendu.scenes.find((x) => (x as THREE.Scene).getObjectByName?.('heros')) as THREE.Scene | undefined;
  if (!s) throw new Error('scène absente');
  return s;
}
const objet = (nom: string) => sceneMusee().getObjectByName(nom) as THREE.Object3D;
const heros = () => objet('heros');

function mouvementReduit(actif: boolean) {
  vi.stubGlobal('matchMedia', vi.fn((q: string) => ({ matches: actif && q.includes('reduced-motion') })));
}

function pointeur(cible: HTMLElement, type: string, x: number, y: number, id = 1) {
  const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true });
  Object.defineProperty(e, 'pointerId', { value: id });
  cible.dispatchEvent(e);
}
function clic(cible: HTMLElement, x: number, y: number) {
  pointeur(cible, 'pointerdown', x, y);
  pointeur(cible, 'pointerup', x, y);
}
const touche = (type: 'keydown' | 'keyup', code: string, key = code, cible: EventTarget = window) => {
  const e = new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true });
  cible.dispatchEvent(e);
  return e;
};

/** Position à l'écran (canvas 800 × 600) d'un point de la scène. */
function surEcran(p: THREE.Vector3): { x: number; y: number } {
  const camera = rendu.camera as THREE.PerspectiveCamera;
  camera.updateMatrixWorld();
  const v = p.clone().project(camera);
  return { x: ((v.x + 1) / 2) * 800, y: ((1 - v.y) / 2) * 600 };
}

describe('scène d’un intérieur de musée', { timeout: 30_000 }, () => {
  let conteneur: HTMLDivElement;
  let rappels: Required<Omit<OptionsSceneMusee, 'plan' | 'hasard' | 'sculptures' | 'decor'>>;

  function creer(options: Partial<OptionsSceneMusee> = {}) {
    const { sculptures, decor } = MUSEE_LOUVRE;
    const scene = creerSceneMusee(conteneur, { plan: PLAN_LOUVRE, sculptures, decor, ...rappels, hasard: () => 0.5, ...options });
    const canvas = conteneur.querySelector('canvas') as HTMLCanvasElement;
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 800, height: 600 } as DOMRect);
    scene.redimensionner(800, 600);
    images(1);
    return { scene, canvas };
  }

  beforeEach(() => {
    conteneur = document.createElement('div');
    document.body.appendChild(conteneur);
    rendu.scenes = [];
    rendu.camera = null;
    vi.spyOn(THREE.Timer.prototype, 'getDelta').mockReturnValue(0.1);
    mouvementReduit(false);
    rappels = {
      onOeuvre: vi.fn(),
      onArrivee: vi.fn(),
      onZone: vi.fn(),
      onAnnonce: vi.fn(),
      onFondClique: vi.fn(),
    };
  });

  afterEach(() => {
    conteneur.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    rendu.boucle = null;
  });

  it('monte un canvas décoratif et annonce la salle de départ', () => {
    const { scene, canvas } = creer();
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
    expect(rappels.onZone).toHaveBeenCalledWith('le Hall Napoléon');
    expect(scene.info()).toEqual({ appels: 0, triangles: 0, qualite: 'normal' });
    scene.redimensionner(0, 0); // ignoré
    scene.redimensionner(400, 800); // portrait : la caméra recule
    images(2);
    scene.dispose();
    expect(conteneur.querySelector('canvas')).toBeNull();
    expect(rendu.dispose).toHaveBeenCalled();
  });

  it('monte la scène MASP avec le moteur commun, sans escalier du Louvre', () => {
    const { scene } = creer({ plan: PLAN_MASP, sculptures: MUSEE_MASP.sculptures, decor: MUSEE_MASP.decor });
    expect(rappels.onZone).toHaveBeenCalledWith('la praça couverte');
    expect(sceneMusee().getObjectByName('oeuvre-nouveau-genre-musical-mondial')).toBeTruthy();
    expect(sceneMusee().getObjectByName('volume-suspendu-masp')?.visible).toBe(false);
    const ombres = objet('ombres') as THREE.InstancedMesh;
    const visiteurs = objet('visiteurs') as THREE.InstancedMesh;
    expect(ombres.frustumCulled).toBe(false);
    expect(visiteurs.frustumCulled).toBe(false);
    expect((ombres.material as THREE.MeshBasicMaterial).polygonOffset).toBe(true);
    expect(rendu.camera?.position.distanceTo(new THREE.Vector3(0, 1, 0))).toBeCloseTo(14);
    images(20);
    const position = new THREE.Vector3();
    const matrice = new THREE.Matrix4();
    expect(visiteurs.count).toBe(4);
    PLAN_MASP.foule.forEach((point, index) => {
      visiteurs.getMatrixAt(index, matrice);
      matrice.decompose(position, new THREE.Quaternion(), new THREE.Vector3());
      expect(position.x).toBeCloseTo(point.x);
      expect(position.z).toBeCloseTo(point.z);
    });
    scene.dispose();
  });

  it('marche au clavier (ZQSD / WASD / flèches), sauf dans un champ de saisie', () => {
    const { scene } = creer();
    const x0 = heros().position.x;
    touche('keydown', 'KeyD');
    images(5);
    expect(heros().position.x).toBeGreaterThan(x0 + 1);
    touche('keyup', 'KeyD');
    const x1 = heros().position.x;
    images(3);
    expect(heros().position.x).toBeCloseTo(x1);

    const fleche = touche('keydown', 'ArrowUp');
    expect(fleche.defaultPrevented).toBe(true);
    window.dispatchEvent(new Event('blur')); // perte de focus : on lâche tout
    touche('keydown', 'KeyE'); // touche ignorée
    touche('keydown', 'KeyW', 'w', document.createElement('input'));
    const z1 = heros().position.z;
    images(3);
    expect(heros().position.z).toBeCloseTo(z1);
    scene.dispose();
  });

  it('marche au joystick et abaisse le mur entre la caméra et le héros', () => {
    const { scene } = creer();
    scene.joystick(0, 1); // vers le sud, contre le mur du hall
    images(20);
    scene.joystick(0, 0);
    const murs = objet('murs') as THREE.InstancedMesh;
    const i = segmentsMurs(PLAN_LOUVRE).findIndex((m) => m.z0 === 5 && m.z1 === 5 && m.x0 === -5);
    const m = new THREE.Matrix4();
    murs.getMatrixAt(i, m);
    const echelle = new THREE.Vector3();
    m.decompose(new THREE.Vector3(), new THREE.Quaternion(), echelle);
    expect(echelle.y).toBeCloseTo(MUR_BAS, 1);
    scene.dispose();
  });

  it('va jusqu’à une œuvre demandée depuis la liste, en changeant de salle', () => {
    const { scene } = creer();
    scene.allerVersOeuvre('inconnue'); // ignoré
    scene.allerVersOeuvre('premiere-femme-sur-la-lune');
    images(150);
    expect(rappels.onArrivee).toHaveBeenCalledWith('premiere-femme-sur-la-lune');
    expect(rappels.onZone).toHaveBeenCalledWith('l’escalier Daru');
    expect(heros().position.y).toBeGreaterThan(1.5); // en haut de l'escalier
    scene.dispose();
  });

  it('marche jusqu’au point cliqué au sol, et signale un clic sur une œuvre', () => {
    const { scene, canvas } = creer();
    // Survol puis clic sur la colonie lunaire, visible depuis le hall (salle voisine).
    scene.allerVersOeuvre('premiere-colonie-lunaire');
    images(60);
    const zone = objet('oeuvre-premiere-colonie-lunaire');
    const centre = surEcran(new THREE.Box3().setFromObject(zone).getCenter(new THREE.Vector3()));
    pointeur(canvas, 'pointermove', centre.x, centre.y);
    expect(canvas.style.cursor).toBe('pointer');
    images(3);
    clic(canvas, centre.x, centre.y);
    expect(rappels.onOeuvre).toHaveBeenCalledWith('premiere-colonie-lunaire');

    // Clic sur le sol, un peu à l'est du héros : il y va.
    const depart = heros().position.clone();
    const cible = surEcran(depart.clone().add(new THREE.Vector3(3, 0, 0)));
    pointeur(canvas, 'pointermove', 5, 5);
    expect(canvas.style.cursor).toBe('default');
    clic(canvas, cible.x, cible.y);
    images(20);
    expect(heros().position.x).toBeGreaterThan(depart.x + 2);

    // Un glisser n'est pas un clic.
    rappels.onOeuvre = vi.fn();
    pointeur(canvas, 'pointerdown', 100, 100);
    pointeur(canvas, 'pointermove', 200, 100);
    pointeur(canvas, 'pointerup', 200, 100);
    pointeur(canvas, 'pointercancel', 200, 100);
    scene.dispose();
  });

  it('inspecte une œuvre : transition, rotation, zoom, clic dans le vide, retour', () => {
    const { scene, canvas } = creer();
    scene.inspecter('inconnue'); // ignoré
    scene.inspecter('premiere-colonie-lunaire');
    expect(heros().visible).toBe(false);
    images(12); // transition de 0,8 s
    expect(objet('oeuvre-premiere-colonie-lunaire').visible).toBe(false); // elle a quitté son socle
    // L'œuvre tourne seule : chaque image est redessinée.
    const nbRendus = rendu.scenes.length;
    images(2);
    expect(rendu.scenes.length).toBeGreaterThan(nbRendus);

    // Les panneaux décalent la vue : l'œuvre se centre dans la place libre.
    scene.redimensionner(1280, 800);
    scene.cadrerInspection({ gauche: 300, droite: 400, haut: 0, bas: 0 });
    images(1);
    expect((rendu.cameras.at(-1) as THREE.PerspectiveCamera).view).toMatchObject({ offsetX: 50, offsetY: 0, enabled: true });

    // Glisser fait tourner l'œuvre (et l'inertie continue un peu).
    pointeur(canvas, 'pointerdown', 300, 300);
    pointeur(canvas, 'pointermove', 360, 320);
    pointeur(canvas, 'pointerup', 360, 320);
    images(3);
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
    expect(touche('keydown', 'ArrowLeft', 'ArrowLeft').defaultPrevented).toBe(true);
    touche('keydown', 'KeyQ', 'q'); // sans effet en inspection
    touche('keydown', '', '+');
    touche('keydown', '', '0');

    // Une autre œuvre directement depuis l'inspection.
    scene.inspecter('roman-le-plus-vendu');
    images(1);
    clic(canvas, 5, 5);
    expect(rappels.onFondClique).toHaveBeenCalled();

    scene.quitterInspection();
    images(12);
    expect(heros().visible).toBe(true);
    expect(objet('oeuvre-premiere-colonie-lunaire').visible).toBe(true);
    scene.quitterInspection(); // déjà sorti : sans effet
    scene.dispose();
  });

  it('zoome à la molette et au pincement en vue spectateur', () => {
    const { scene, canvas } = creer();
    const hauteur = () => (rendu.camera as THREE.PerspectiveCamera).position.y;
    images(30);
    const avant = hauteur();
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, cancelable: true }));
    images(30);
    expect(hauteur()).toBeLessThan(avant);

    pointeur(canvas, 'pointerdown', 300, 300, 1);
    pointeur(canvas, 'pointerdown', 400, 300, 2);
    pointeur(canvas, 'pointermove', 420, 300, 2);
    pointeur(canvas, 'pointermove', 480, 300, 2);
    pointeur(canvas, 'pointerup', 480, 300, 2);
    pointeur(canvas, 'pointerup', 300, 300, 1);
    images(30);
    expect(hauteur()).toBeLessThan(avant);
    scene.dispose();
  });

  it('anime le musée : chat, déambulateur puis agent qui salue', () => {
    let valeur = 0;
    const { scene } = creer({ hasard: () => valeur });
    const annonces = rappels.onAnnonce as ReturnType<typeof vi.fn>;
    images(120); // premier événement après 10 s
    expect(annonces).toHaveBeenCalledWith('Un chat traverse le Hall Napoléon !');
    expect(objet('acteur-chat').visible).toBe(true);
    images(200);
    expect(objet('acteur-chat').visible).toBe(false);
    images(260);
    expect(annonces.mock.calls.some(([t]) => String(t).includes('déambulateur'))).toBe(true);
    valeur = 0.6; // le prochain tirage choisit l'agent
    images(700);
    expect(annonces.mock.calls.some(([t]) => String(t).includes('agent de sécurité fait sa ronde'))).toBe(true);
    images(200);
    expect(annonces).toHaveBeenCalledWith('L’agent de sécurité te fait un petit signe.');
    scene.dispose();
  });

  it('monte à l’étage du Met par le grand escalier, et y affiche le décor de la salle', () => {
    const { plan, sculptures, decor } = MUSEE_METROPOLITAN;
    const { scene } = creer({ plan, sculptures, decor });
    expect(rappels.onZone).toHaveBeenCalledWith('le Great Hall');
    expect(objet('caissons').visible).toBe(true); // toit d'une salle voisine
    expect(objet('puits-europe').visible).toBe(false); // l'étage est loin : masqué
    scene.allerVersOeuvre('bibliotheque-numerique-oeuvres-humanite');
    images(150);
    expect(rappels.onArrivee).toHaveBeenCalledWith('bibliotheque-numerique-oeuvres-humanite');
    expect(heros().position.y).toBeGreaterThan(3);
    expect(objet('urnes').visible).toBe(false); // le Great Hall n'est plus voisin
    scene.dispose();
  });

  it('revient exactement à la vue d’avant après l’inspection d’une œuvre du Met en vitrine', () => {
    const { plan, sculptures, decor } = MUSEE_METROPOLITAN;
    const { scene } = creer({ plan, sculptures, decor });
    images(30); // la caméra se pose
    const camera = rendu.camera as THREE.PerspectiveCamera;
    const avant = camera.position.clone();
    const regardAvant = camera.quaternion.clone();
    scene.inspecter('supraconducteur-temperature-ambiante');
    images(12);
    expect(camera.position.distanceTo(avant)).toBeGreaterThan(1); // la caméra est partie vers l'œuvre
    scene.quitterInspection();
    images(12);
    expect(camera.position.distanceTo(avant)).toBeLessThan(1e-6);
    expect(camera.quaternion.angleTo(regardAvant)).toBeLessThan(1e-6);
    scene.dispose();
  });

  it('au Met, le chat file s’asseoir au bord du bassin du temple de Dendour', () => {
    const { plan, sculptures, decor } = MUSEE_METROPOLITAN;
    const { scene } = creer({ plan, sculptures, decor, hasard: () => 0 });
    scene.allerVersOeuvre('supraconducteur-temperature-ambiante');
    const annonces = rappels.onAnnonce as ReturnType<typeof vi.fn>;
    const [, bassin] = plan.blocs ?? [];
    const perchoir = plan.perchoirChat ?? { x: 0, z: 0 };
    let dansLEau = false;
    let assis = 0; // images passées assis au perchoir
    for (let i = 0; i < 400; i++) {
      images(1);
      const chat = objet('acteur-chat');
      const { x, z } = chat.position;
      if (chat.visible && x > bassin.x0 && x < bassin.x1 && z > bassin.z0 && z < bassin.z1) dansLEau = true;
      if (chat.visible && Math.hypot(x - perchoir.x, z - perchoir.z) < 0.1) assis++;
    }
    expect(annonces).toHaveBeenCalledWith('Un chat s’assoit au bord du bassin du temple de Dendour.');
    expect(dansLEau).toBe(false);
    expect(assis).toBeGreaterThan(40); // il reste assis plusieurs secondes à regarder l'eau
    expect(objet('acteur-chat').visible).toBe(false); // puis l'événement se termine
    scene.dispose();
  });

  it('se met en pause quand l’onglet est caché', () => {
    const { scene } = creer();
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rendu.boucle).toBeNull();
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rendu.boucle).not.toBeNull();
    scene.dispose();
  });

  it('passe en qualité légère si les images sont trop lentes', () => {
    vi.spyOn(THREE.Timer.prototype, 'getDelta').mockReturnValue(1 / 15);
    const { scene } = creer();
    images(120);
    expect(scene.info().qualite).toBe('leger');
    expect(rendu.setPixelRatio).toHaveBeenLastCalledWith(1);
    expect((objet('visiteurs') as THREE.InstancedMesh).count).toBe(2);
    scene.dispose();
  });

  it('va droit au but quand les animations sont réduites', () => {
    mouvementReduit(true);
    const { scene } = creer();
    scene.inspecter('memorial-civilisations-humaines');
    images(1);
    expect(objet('oeuvre-memorial-civilisations-humaines').visible).toBe(false);
    scene.quitterInspection();
    images(1);
    expect(heros().visible).toBe(true);
    scene.dispose();
  });
});
