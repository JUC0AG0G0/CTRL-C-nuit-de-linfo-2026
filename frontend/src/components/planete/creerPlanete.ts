import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type ContinentId, continentEn } from './continents';
import { creerAtmosphere } from './atmosphere';
import { creerCreaturesMarines } from './creaturesMarines';
import { SURPRISES, estMarine, surpriseEnMer, type Surprise, type SurpriseMarine } from './surprises';
import { creerLune } from './lune';
import { creerEspace } from './espace';
import { type MaquettesMusees, creerMaquettesMusees } from './maquetteMusee';
import { MUSEES } from './musees';
import { type Orientation, approcher, bornerInclinaison, decaler, orientationVers } from './orientation';
import { RAYON, altitudeTerre, bruit, versVecteur } from './relief';

const ALTITUDE_NUAGES = 0.34;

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
      if (altitude > 0.0688) couleur.lerp(COULEUR_SOMMET, 0.6);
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
    nuage.position.copy(versVecteur(lon, lat)).multiplyScalar(RAYON + ALTITUDE_NUAGES);
    nuage.lookAt(0, 0, 0);
    groupe.add(nuage);
  }
  return groupe;
}

/** Champ d'étoiles lointain. */
function creerEtoiles(): THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> {
  const nombre = 600;
  const positions = new Float32Array(nombre * 3);
  const couleurs = new Float32Array(nombre * 3);
  const teintes = [0xffeac3, 0xb9caff, 0xffb6db].map((couleur) => new THREE.Color(couleur));
  const v = new THREE.Vector3();
  for (let i = 0; i < nombre; i++) {
    // Répartition déterministe (spirale de Fibonacci) : même ciel à chaque visite.
    const y = 1 - (2 * (i + 0.5)) / nombre;
    const r = Math.sqrt(1 - y * y);
    const t = i * 2.399963;
    v.set(Math.cos(t) * r, y, Math.sin(t) * r).multiplyScalar(30 + (i % 7) * 3);
    v.toArray(positions, i * 3);
    teintes[i % teintes.length].toArray(couleurs, i * 3);
  }
  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometrie.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
  const etoiles = new THREE.Points(geometrie, new THREE.PointsMaterial({
    vertexColors: true, size: 0.20, transparent: true, opacity: 0.8, depthWrite: false,
  }));
  etoiles.name = 'etoiles';
  return etoiles;
}

/** Commandes de navigation exposées à l'interface (barres latérales). */
export interface ControlePlanete {
  /** Fait tourner la planète jusqu'à placer (lon, lat) face à la caméra. */
  allerVers(lon: number, lat: number): void;
  /** Décale la vue : dLon > 0 vers l'est, dLat > 0 vers le nord (degrés). */
  tourner(dLon: number, dLat: number): void;
  /** Active ou coupe la rotation automatique. */
  rotationAuto(active: boolean): void;
  animationsActives(active: boolean): void;
  /** Révèle une surprise ; une créature marine sort à l'endroit cliqué (lon, lat) s'il est donné. */
  revelerSurprise(id: Surprise | null, ou?: readonly [number, number]): void;
  /** Tourne vers (lon, lat) puis plonge dessus en zoomant, pour entrer dans un musée. */
  plongerVers(lon: number, lat: number): void;
  /** Part de la vue plongée sur (lon, lat) et recule jusqu'à la planète entière : retour d'un musée. */
  emergerDe(lon: number, lat: number): void;
}

/** Durée du plongeon vers un musée (s) et grossissement final. */
const DUREE_PLONGEE = 1.4;
const ZOOM_PLONGEE = 4;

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
  /** Appelé au clic sur un océan à surprise, avec la position cliquée (lon, lat). */
  onSurprise?: (id: SurpriseMarine, ou: [number, number]) => void;
  onContextePerdu?: () => void;
}

/** Au-delà de ce déplacement (px), un appui devient un glisser et non un clic. */
const SEUIL_CLIC = 6;
/** Place de la caméra en paysage : assez loin pour voir la planète entière avec un peu d'espace autour. */
export const POSITION_CAMERA = new THREE.Vector3(0, 0.6, 3.6).multiplyScalar(1.3);

/** Monte la scène dans le conteneur. Lève une erreur si WebGL est indisponible. */
export function creerScenePlanete(conteneur: HTMLElement, options: OptionsScene = {}): ScenePlanete {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x161a4d, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.display = 'block';
  canvas.style.touchAction = 'none';
  conteneur.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.copy(POSITION_CAMERA);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xdff3ff, 0x2a1f40, 1.2));
  const soleil = new THREE.DirectionalLight(0xfff1d0, 2.2);
  soleil.position.set(4, 3, 5);
  scene.add(soleil);

  const { geometrie, facesParContinent } = creerGeometriePlanete();
  const planete = new THREE.Mesh(
    geometrie,
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }),
  );
  const nuages = creerNuages();
  const musees: MaquettesMusees = creerMaquettesMusees(MUSEES, planete);
  // Europe et Afrique face à la caméra au chargement.
  planete.rotation.y = -Math.PI / 2 + 0.3;
  const creatures = creerCreaturesMarines();
  planete.add(nuages, musees.groupe, creatures.groupe);
  const espace = creerEspace();
  espace.animer(0);
  espace.cadrer(camera);
  const lune = creerLune();
  const atmos = creerAtmosphere();
  const etoiles = creerEtoiles();
  scene.add(planete, atmos, etoiles, espace.soleil, espace.orbites, lune.groupe);

  // Recherche du musée sous le pointeur ; la planète masque les musées de l'autre face.
  const raycaster = new THREE.Raycaster();
  const pointeur = new THREE.Vector2();
  const pointLocal = new THREE.Vector3();
  const cibleSous = (e: PointerEvent, clic = false): { musee?: string; surprise?: SurpriseMarine; ou?: [number, number] } => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return {};
    pointeur.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld();
    raycaster.setFromCamera(pointeur, camera);
    const touche = raycaster.intersectObjects(musees.zones, false)[0];
    if (!touche && !(clic && options.onSurprise)) return {};
    const surface = raycaster.intersectObject(planete, false)[0];
    if (touche && (!surface || touche.distance <= surface.distance)) {
      return { musee: touche.object.userData.museeId as string };
    }
    if (!clic || !surface || facesParContinent[surface.faceIndex ?? -1] !== null) return {};
    const ou = versLonLat(planete.worldToLocal(pointLocal.copy(surface.point)));
    return { surprise: surpriseEnMer(...ou), ou };
  };
  let survole: string | null = null;

  const mouvementReduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  /** Orientation visée par les barres latérales (null = libre). */
  let cible: Orientation | null = null;
  let auto = !mouvementReduit;
  let animations = !mouvementReduit;
  /** Avancement du plongeon vers un musée (de 0 à 1 ; -1 = pas de plongeon). */
  let plongee = -1;
  /** Vrai quand on recule (retour d'un musée) au lieu de plonger. */
  let emersion = false;
  const cadrerPlongee = () => {
    const t = emersion ? 1 - plongee : plongee;
    const k = t * t * (3 - 2 * t);
    camera.zoom = 1 + (ZOOM_PLONGEE - 1) * k;
    // La visée glisse du centre de la planète vers le musée, qui reste au milieu de l'écran.
    camera.lookAt(0, 0, k * RAYON);
    camera.updateProjectionMatrix();
  };
  const orientationActuelle = (): Orientation => ({ y: planete.rotation.y, x: planete.rotation.x });
  const viser = (o: Orientation) => {
    auto = false;
    if (!animations) {
      // Pas d'animation : on se place directement.
      planete.rotation.set(o.x, o.y, 0);
      cible = null;
      redessinerSiArret();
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
      survole = cibleSous(e).musee ?? null;
      canvas.style.cursor = survole ? 'pointer' : 'grab';
      redessinerSiArret();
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
    redessinerSiArret();
  };
  const auPointeurHaut = (e: PointerEvent) => {
    const clic = glisse && !deplace;
    glisse = false;
    canvas.style.cursor = 'grab';
    if (!clic) return;
    const { musee, surprise, ou } = cibleSous(e, true);
    if (musee) options.onMusee?.(musee);
    if (surprise && ou) options.onSurprise?.(surprise, ou);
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
  const dessiner = () => {
    musees.animer(temps, survole, !animations);
    renderer.render(scene, camera);
  };
  const redessinerSiArret = () => {
    if (!animations && !document.hidden) dessiner();
  };
  const image = () => {
    const dt = Math.min(horloge.getDelta(), 0.1);
    temps += dt;
    if (cible) {
      const pas = approcher(orientationActuelle(), cible, dt);
      planete.rotation.set(pas.orientation.x, pas.orientation.y, 0);
      if (pas.arrivee) cible = null;
    } else if (!glisse && auto) {
      planete.rotation.y += dt * 0.12;
    }
    nuages.rotation.y += dt * 0.05;
    nuages.children.forEach((nuage, i) => nuage.position.setLength(RAYON + ALTITUDE_NUAGES + 0.018 * Math.sin(temps * 1.2 + i)));
    etoiles.rotation.y = temps * 0.012;
    etoiles.material.opacity = 0.76 + 0.14 * Math.sin(temps * 0.9);
    atmos.material.uniforms.intensite.value = 0.60 + 0.11 * Math.sin(temps * 0.85);
    soleil.intensity = 2.2 + 0.16 * Math.sin(temps * 0.7);
    espace.animer(temps);
    lune.animer(temps);
    // Attends que la caméra montre l’océan pour que la sortie soit visible.
    const explorationCadree = !cible
      || Math.cos(cible.y - planete.rotation.y) * Math.cos(cible.x - planete.rotation.x) > 0.78;
    creatures.animer(temps, explorationCadree ? dt : 0);
    if (plongee >= 0 && plongee < 1) {
      plongee = Math.min(1, plongee + dt / DUREE_PLONGEE);
      cadrerPlongee();
      if (plongee === 1 && emersion) finirEmersion();
    }
    dessiner();
  };
  const finirEmersion = () => {
    plongee = -1;
    emersion = false;
    reglerBoucle();
  };
  const reglerBoucle = () => {
    horloge.getDelta();
    renderer.setAnimationLoop(animations && !document.hidden ? image : null);
    redessinerSiArret();
  };
  const auContextePerdu = () => {
    renderer.setAnimationLoop(null);
    options.onContextePerdu?.();
  };
  canvas.addEventListener('webglcontextlost', auContextePerdu);
  document.addEventListener('visibilitychange', reglerBoucle);
  reglerBoucle();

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
    animationsActives(active) {
      animations = active && !mouvementReduit;
      if (!animations && cible) {
        planete.rotation.set(cible.x, cible.y, 0);
        cible = null;
      }
      reglerBoucle();
    },
    plongerVers(lon, lat) {
      emersion = false;
      viser(orientationVers(lon, lat));
      if (animations) {
        plongee = 0;
        // Même si les animations sont en pause, le plongeon doit se jouer.
        renderer.setAnimationLoop(image);
      } else {
        plongee = 1;
        cadrerPlongee();
        redessinerSiArret();
      }
    },
    emergerDe(lon, lat) {
      const o = orientationVers(lon, lat);
      planete.rotation.set(o.x, o.y, 0);
      cible = null;
      auto = false;
      emersion = true;
      plongee = 0;
      cadrerPlongee();
      if (animations) {
        horloge.getDelta();
        renderer.setAnimationLoop(image);
      } else {
        // Sans animation : la planète entière, tout de suite.
        plongee = 1;
        cadrerPlongee();
        finirEmersion();
      }
    },
    revelerSurprise(id, ou) {
      const marine = id && estMarine(id) ? id : null;
      creatures.afficher(marine, !animations, ou);
      lune.afficherAstronaute(id === 'astronaute');
      if (marine && ou) {
        // La créature sort là où l'on a cliqué : la planète s'arrête pour la laisser sous le doigt.
        auto = false;
        cible = null;
        redessinerSiArret();
      } else if (marine) {
        const [lon, lat] = SURPRISES[marine].position;
        viser(orientationVers(lon, lat));
      } else {
        redessinerSiArret();
      }
    },
    redimensionner(largeur, hauteur) {
      if (largeur <= 0 || hauteur <= 0) return;
      camera.aspect = largeur / hauteur;
      // En portrait, on recule la caméra pour que la planète tienne en largeur.
      const recul = camera.aspect < 1 ? 1 / camera.aspect : 1;
      camera.position.copy(POSITION_CAMERA).multiplyScalar(recul);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      espace.cadrer(camera);
      lune.cadrer(camera, largeur, hauteur);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2_000_000 / (largeur * hauteur))));
      renderer.setSize(largeur, hauteur, false);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      redessinerSiArret();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      document.removeEventListener('visibilitychange', reglerBoucle);
      canvas.removeEventListener('webglcontextlost', auContextePerdu);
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
