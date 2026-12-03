import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type ContinentId, continentEn } from './continents';
import { type MaquettesMusees, creerMaquettesMusees } from './maquetteMusee';
import { MUSEES } from './musees';
import { type Orientation, approcher, bornerInclinaison, decaler, orientationVers } from './orientation';
import { RAYON, altitudeTerre, bruit, versVecteur } from './relief';

const COULEUR_OCEAN = new THREE.Color(0x2f6fb3);
const COULEUR_OCEAN_PROFOND = new THREE.Color(0x24548c);
const COULEUR_SOMMET = new THREE.Color(0xf4f1e8);

/** Convertit un point de la sphère en longitude / latitude (degrés). */
export function versLonLat(v: THREE.Vector3): [number, number] {
  const n = v.clone().normalize();
  const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)));
  const lon = THREE.MathUtils.radToDeg(Math.atan2(-n.z, n.x));
  return [lon, lat];
}

export interface Planete {
  geometrie: THREE.BufferGeometry;
  /** Continent de chaque face (null = océan), dans l'ordre des triangles. */
  facesParContinent: (ContinentId | null)[];
}

/**
 * Construit la géométrie low-poly : un icosaèdre subdivisé, terres surélevées
 * avec un relief en facettes, couleur unie par face (flat shading).
 */
export function creerGeometriePlanete(detail = 24): Planete {
  const base = mergeVertices(new THREE.IcosahedronGeometry(RAYON, detail));
  const pos = base.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  // 1. Relief par sommet (partagé entre faces : pas de trou dans le maillage).
  const terre: boolean[] = [];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const [lon, lat] = versLonLat(v);
    const estTerre = continentEn(lon, lat) !== null;
    terre.push(estTerre);
    const hauteur = estTerre ? altitudeTerre(v) : 0;
    v.setLength(RAYON + hauteur);
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  // 2. Faces indépendantes pour colorer chaque triangle d'une seule teinte.
  const geometrie = base.toNonIndexed();
  base.dispose();
  const p = geometrie.getAttribute('position') as THREE.BufferAttribute;
  const couleurs = new Float32Array(p.count * 3);
  const facesParContinent: (ContinentId | null)[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const couleur = new THREE.Color();

  for (let f = 0; f < p.count; f += 3) {
    a.fromBufferAttribute(p, f);
    b.fromBufferAttribute(p, f + 1);
    c.fromBufferAttribute(p, f + 2);
    centre.copy(a).add(b).add(c).divideScalar(3);
    const [lon, lat] = versLonLat(centre);
    const continent = continentEn(lon, lat);
    facesParContinent.push(continent?.id ?? null);

    if (continent) {
      const altitude = centre.length() - RAYON;
      couleur.setHex(continent.couleur);
      // Sommets enneigés sur les reliefs les plus hauts, légères nuances sinon.
      if (altitude > 0.07) couleur.lerp(COULEUR_SOMMET, 0.6);
      else couleur.offsetHSL(0, 0, (bruit(centre) - 0.5) * 0.08);
    } else {
      couleur.copy(COULEUR_OCEAN).lerp(COULEUR_OCEAN_PROFOND, bruit(centre));
    }
    for (let k = 0; k < 3; k++) couleur.toArray(couleurs, (f + k) * 3);
  }

  geometrie.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
  geometrie.computeVertexNormals();
  return { geometrie, facesParContinent };
}

/** Petits nuages en facettes qui flottent autour de la planète (décor original). */
function creerNuages(): THREE.Group {
  const groupe = new THREE.Group();
  const materiau = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
  const forme = new THREE.IcosahedronGeometry(0.05, 0);
  const positions: [number, number][] = [
    [-30, 45], [20, 10], [100, 30], [150, -20], [-100, -10], [-60, 20], [60, -40], [-150, 40],
  ];
  for (const [lon, lat] of positions) {
    const nuage = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const bloc = new THREE.Mesh(forme, materiau);
      bloc.position.set(i * 0.05 - 0.05, 0, (i % 2) * 0.02);
      bloc.scale.setScalar(1 - Math.abs(i - 1) * 0.3);
      nuage.add(bloc);
    }
    nuage.position.copy(versVecteur(lon, lat)).multiplyScalar(RAYON + 0.2);
    nuage.lookAt(0, 0, 0);
    groupe.add(nuage);
  }
  return groupe;
}

/** Champ d'étoiles lointain. */
function creerEtoiles(): THREE.Points {
  const nombre = 600;
  const positions = new Float32Array(nombre * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < nombre; i++) {
    // Répartition déterministe (spirale de Fibonacci) : même ciel à chaque visite.
    const y = 1 - (2 * (i + 0.5)) / nombre;
    const r = Math.sqrt(1 - y * y);
    const t = i * 2.399963;
    v.set(Math.cos(t) * r, y, Math.sin(t) * r).multiplyScalar(30 + (i % 7) * 3);
    v.toArray(positions, i * 3);
  }
  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geometrie, new THREE.PointsMaterial({ color: 0xfff6d5, size: 0.15 }));
}

/** Commandes de navigation exposées à l'interface (barres latérales). */
export interface ControlePlanete {
  /** Fait tourner la planète jusqu'à placer (lon, lat) face à la caméra. */
  allerVers(lon: number, lat: number): void;
  /** Décale la vue : dLon > 0 vers l'est, dLat > 0 vers le nord (degrés). */
  tourner(dLon: number, dLat: number): void;
  /** Active ou coupe la rotation automatique. */
  rotationAuto(active: boolean): void;
}

export interface ScenePlanete extends ControlePlanete {
  /** Adapte le rendu à la taille du conteneur (en pixels CSS). */
  redimensionner(largeur: number, hauteur: number): void;
  dispose(): void;
}

export interface OptionsScene {
  /** Appelé quand l'utilisateur fait tourner la planète à la main. */
  onRotationManuelle?: () => void;
  /** Appelé quand l'utilisateur clique (ou touche) un musée. */
  onMusee?: (id: string) => void;
}

/** Au-delà de ce déplacement (px), un appui devient un glisser et non un clic. */
const SEUIL_CLIC = 6;

/** Monte la scène dans le conteneur. Lève une erreur si WebGL est indisponible. */
export function creerScenePlanete(conteneur: HTMLElement, options: OptionsScene = {}): ScenePlanete {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x161a4d);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.display = 'block';
  canvas.style.touchAction = 'none';
  conteneur.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0.6, 3.6);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xdff3ff, 0x2a1f40, 1.2));
  const soleil = new THREE.DirectionalLight(0xfff1d0, 2.2);
  soleil.position.set(4, 3, 5);
  scene.add(soleil);

  const { geometrie } = creerGeometriePlanete();
  const planete = new THREE.Mesh(
    geometrie,
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }),
  );
  // Europe et Afrique face à la caméra au chargement.
  planete.rotation.y = -Math.PI / 2 + 0.3;
  const nuages = creerNuages();
  const musees: MaquettesMusees = creerMaquettesMusees(MUSEES);
  planete.add(nuages, musees.groupe);
  scene.add(planete, creerEtoiles());

  // Recherche du musée sous le pointeur ; la planète masque les musées de l'autre face.
  const raycaster = new THREE.Raycaster();
  const pointeur = new THREE.Vector2();
  const ciblesClic: THREE.Object3D[] = [planete, ...musees.zones];
  const museeSous = (e: PointerEvent): string | null => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointeur.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld();
    raycaster.setFromCamera(pointeur, camera);
    const touche = raycaster.intersectObjects(ciblesClic, false)[0];
    return (touche?.object.userData.museeId as string | undefined) ?? null;
  };
  let survole: string | null = null;

  const mouvementReduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  /** Orientation visée par les barres latérales (null = libre). */
  let cible: Orientation | null = null;
  let auto = !mouvementReduit;
  const orientationActuelle = (): Orientation => ({ y: planete.rotation.y, x: planete.rotation.x });
  const viser = (o: Orientation) => {
    auto = false;
    if (mouvementReduit) {
      // Pas d'animation : on se place directement.
      planete.rotation.set(o.x, o.y, 0);
      cible = null;
    } else {
      cible = o;
    }
  };

  // Rotation au glisser (souris, tactile, stylet).
  let glisse = false;
  let deplace = false;
  let departX = 0;
  let departY = 0;
  let dernierX = 0;
  let dernierY = 0;
  const auPointeurBas = (e: PointerEvent) => {
    glisse = true;
    deplace = false;
    departX = dernierX = e.clientX;
    departY = dernierY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  };
  const auPointeurBouge = (e: PointerEvent) => {
    if (!glisse) {
      // Survol : main sur les musées, et la maquette grossit.
      survole = museeSous(e);
      canvas.style.cursor = survole ? 'pointer' : 'grab';
      return;
    }
    if (!deplace && Math.hypot(e.clientX - departX, e.clientY - departY) < SEUIL_CLIC) return;
    if (!deplace) {
      deplace = true;
      cible = null; // la main reprend le contrôle
      canvas.style.cursor = 'grabbing';
    }
    options.onRotationManuelle?.();
    planete.rotation.y += (e.clientX - dernierX) * 0.008;
    planete.rotation.x = bornerInclinaison(planete.rotation.x + (e.clientY - dernierY) * 0.008);
    dernierX = e.clientX;
    dernierY = e.clientY;
  };
  const auPointeurHaut = (e: PointerEvent) => {
    const clic = glisse && !deplace;
    glisse = false;
    canvas.style.cursor = 'grab';
    if (!clic) return;
    const id = museeSous(e);
    if (id) options.onMusee?.(id);
  };
  const auPointeurAnnule = () => {
    glisse = false;
  };
  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', auPointeurBas);
  canvas.addEventListener('pointermove', auPointeurBouge);
  canvas.addEventListener('pointerup', auPointeurHaut);
  canvas.addEventListener('pointercancel', auPointeurAnnule);

  const horloge = new THREE.Clock();
  let temps = 0;
  renderer.setAnimationLoop(() => {
    const dt = horloge.getDelta();
    temps += dt;
    musees.animer(temps, dt, survole, mouvementReduit);
    if (cible) {
      const pas = approcher(orientationActuelle(), cible, dt);
      planete.rotation.set(pas.orientation.x, pas.orientation.y, 0);
      if (pas.arrivee) cible = null;
    } else if (!glisse && auto) {
      planete.rotation.y += dt * 0.12;
    }
    if (!mouvementReduit) nuages.rotation.y += dt * 0.05;
    renderer.render(scene, camera);
  });

  return {
    allerVers(lon, lat) {
      viser(orientationVers(lon, lat));
    },
    tourner(dLon, dLat) {
      viser(decaler(cible ?? orientationActuelle(), dLon, dLat));
    },
    rotationAuto(active) {
      auto = active && !mouvementReduit;
      if (auto) cible = null;
    },
    redimensionner(largeur, hauteur) {
      if (largeur <= 0 || hauteur <= 0) return;
      camera.aspect = largeur / hauteur;
      // En portrait, on recule la caméra pour que la planète tienne en largeur.
      const recul = camera.aspect < 1 ? 1 / Math.max(camera.aspect, 0.5) : 1;
      camera.position.set(0, 0.6, 3.6).multiplyScalar(recul);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(largeur, hauteur, false);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
    },
    dispose() {
      renderer.setAnimationLoop(null);
      canvas.removeEventListener('pointerdown', auPointeurBas);
      canvas.removeEventListener('pointermove', auPointeurBouge);
      canvas.removeEventListener('pointerup', auPointeurHaut);
      canvas.removeEventListener('pointercancel', auPointeurAnnule);
      const materiaux = new Set<THREE.Material>();
      const geometries = new Set<THREE.BufferGeometry>();
      scene.traverse((objet) => {
        if (objet instanceof THREE.Mesh || objet instanceof THREE.Points) {
          geometries.add(objet.geometry);
          const m = objet.material as THREE.Material | THREE.Material[];
          (Array.isArray(m) ? m : [m]).forEach((x) => materiaux.add(x));
        }
      });
      geometries.forEach((g) => g.dispose());
      materiaux.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
