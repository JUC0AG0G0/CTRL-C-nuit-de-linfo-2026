import * as THREE from 'three';
import type { Forme3D, PlacementObjet3D } from '../types';

/** Hauteur du dessus des piédestaux. */
export const HAUTEUR_PIEDESTAL = 1;
/** Déplacement maximal (px) pour qu'un appui compte comme un clic. */
const SEUIL_CLIC = 6;

/** Géométrie d'une forme d'œuvre (taille ~1 unité). */
export function creerGeometrie(forme: Forme3D): THREE.BufferGeometry {
  switch (forme) {
    case 'sphere':
      return new THREE.SphereGeometry(0.5, 32, 16);
    case 'cube':
      return new THREE.BoxGeometry(0.8, 0.8, 0.8);
    case 'tore':
      return new THREE.TorusGeometry(0.4, 0.15, 16, 48);
    case 'cone':
      return new THREE.ConeGeometry(0.45, 0.9, 32);
    case 'cylindre':
      return new THREE.CylinderGeometry(0.4, 0.4, 0.9, 32);
    case 'icosaedre':
      return new THREE.IcosahedronGeometry(0.5, 0);
  }
}

/** Un piédestal surmonté de l'œuvre ; l'œuvre porte son slug dans `userData`. */
export function creerPiedestal(objet: PlacementObjet3D): THREE.Group {
  const groupe = new THREE.Group();
  groupe.name = `piedestal-${objet.slug}`;
  const [x, z] = objet.position;
  groupe.position.set(x, 0, z);

  const socle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.7, HAUTEUR_PIEDESTAL, 32),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.8 }),
  );
  socle.position.y = HAUTEUR_PIEDESTAL / 2;
  socle.userData.slug = objet.slug;

  const oeuvre = new THREE.Mesh(
    creerGeometrie(objet.forme),
    new THREE.MeshStandardMaterial({ color: objet.couleur, roughness: 0.35, metalness: 0.2 }),
  );
  oeuvre.name = objet.slug;
  oeuvre.position.y = HAUTEUR_PIEDESTAL + 0.6;
  oeuvre.userData.slug = objet.slug;
  oeuvre.userData.oeuvre = true;

  groupe.add(socle, oeuvre);
  return groupe;
}

/** Slug de l'œuvre la plus proche touchée par un rayon, ou null. */
export function slugTouche(intersections: readonly THREE.Intersection[]): string | null {
  for (const { object } of intersections) {
    let courant: THREE.Object3D | null = object;
    while (courant) {
      const slug: unknown = courant.userData.slug;
      if (typeof slug === 'string') return slug;
      courant = courant.parent;
    }
  }
  return null;
}

/** Coordonnées du pointeur dans le repère normalisé de three.js (-1 → 1). */
export function pointeurNormalise(x: number, y: number, rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>) {
  return new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
}

export interface Salle3D {
  redimensionner(largeur: number, hauteur: number): void;
  /** Met une œuvre en valeur (ou aucune avec null). */
  surligner(slug: string | null): void;
  dispose(): void;
}

interface Options {
  onSelection: (slug: string) => void;
  /** Couleur de fond (CSS). */
  fond?: string;
  /** Désactive la rotation des œuvres. */
  mouvementReduit?: boolean;
}

/** Monte une salle 3D cliquable dans `conteneur`. */
export function creerSalle3D(conteneur: HTMLElement, objets: readonly PlacementObjet3D[], options: Options): Salle3D {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(options.fond ?? '#0b1026');

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 3.5, 8);
  camera.lookAt(0, 1.2, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.2));
  const spot = new THREE.DirectionalLight(0xffffff, 1.5);
  spot.position.set(3, 8, 5);
  scene.add(spot);

  const sol = new THREE.Mesh(
    new THREE.CircleGeometry(8, 48),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 1 }),
  );
  sol.rotation.x = -Math.PI / 2;
  scene.add(sol);

  const piedestaux = objets.map(creerPiedestal);
  scene.add(...piedestaux);
  const oeuvres = piedestaux.flatMap((g) => g.children.filter((c): c is THREE.Mesh => c.userData.oeuvre === true));

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  // Le canvas suit la taille du conteneur (setSize ne touche pas au style).
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%' });
  conteneur.appendChild(canvas);

  const rayon = new THREE.Raycaster();
  const viser = (e: PointerEvent) => {
    rayon.setFromCamera(pointeurNormalise(e.clientX, e.clientY, canvas.getBoundingClientRect()), camera);
    return slugTouche(rayon.intersectObjects(piedestaux, true));
  };

  let survol: string | null = null;
  let surligne: string | null = null;
  let appui: { x: number; y: number } | null = null;

  const auPointeurBas = (e: PointerEvent) => {
    appui = { x: e.clientX, y: e.clientY };
  };
  const auPointeurHaut = (e: PointerEvent) => {
    const depart = appui;
    appui = null;
    if (!depart || Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > SEUIL_CLIC) return;
    const slug = viser(e);
    if (slug) options.onSelection(slug);
  };
  const auPointeurBouge = (e: PointerEvent) => {
    survol = viser(e);
    canvas.style.cursor = survol ? 'pointer' : 'default';
  };
  canvas.addEventListener('pointerdown', auPointeurBas);
  canvas.addEventListener('pointerup', auPointeurHaut);
  canvas.addEventListener('pointermove', auPointeurBouge);

  const horloge = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(horloge.getDelta(), 0.1);
    for (const mesh of oeuvres) {
      const actif = mesh.name === survol || mesh.name === surligne;
      if (!options.mouvementReduit) mesh.rotation.y += dt * (actif ? 1.5 : 0.4);
      mesh.scale.setScalar(actif ? 1.15 : 1);
    }
    renderer.render(scene, camera);
  });

  return {
    redimensionner(largeur, hauteur) {
      if (largeur <= 0 || hauteur <= 0) return;
      camera.aspect = largeur / hauteur;
      camera.updateProjectionMatrix();
      renderer.setSize(largeur, hauteur, false);
    },
    surligner(slug) {
      surligne = slug;
    },
    dispose() {
      renderer.setAnimationLoop(null);
      canvas.removeEventListener('pointerdown', auPointeurBas);
      canvas.removeEventListener('pointerup', auPointeurHaut);
      canvas.removeEventListener('pointermove', auPointeurBouge);
      scene.traverse((objet) => {
        if (objet instanceof THREE.Mesh) {
          objet.geometry.dispose();
          (objet.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
