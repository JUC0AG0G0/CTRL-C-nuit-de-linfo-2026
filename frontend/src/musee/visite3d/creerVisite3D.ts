import * as THREE from 'three';
import { creerPiedestal } from '../scene3d/creerSalle3D';
import { TOUCHES_DEPLACEMENT, VITESSE, type Vue, deplacer, orienter, vecteurDeplacement } from './deplacement';
import { oeuvreVisee } from './interaction';
import { HAUTEUR_TABLEAUX, pieceA } from './plan';
import { couleurDepuisSlug, textureTableau } from './texture';
import type { Boite, PlanMusee, Tableau } from './types';

/** Hauteur des yeux du visiteur (m). */
export const HAUTEUR_YEUX = 1.6;

export interface Visite3D {
  redimensionner(largeur: number, hauteur: number): void;
  /** Touche enfoncée ou relâchée ; renvoie vrai si c'est une touche de déplacement. */
  touche(code: string, enfoncee: boolean): boolean;
  /** Relâche toutes les touches (perte du focus). */
  relacher(): void;
  /** Tourne le regard (mouvement de souris en pixels). */
  regarder(mouvementX: number, mouvementY: number): void;
  /** Œuvre sous le point (x, y) de l'écran, en coordonnées normalisées (-1 → 1). */
  viser(x: number, y: number): string | null;
  dispose(): void;
}

interface Options {
  /** Appelé quand l'œuvre au centre du viseur change. */
  onCible?: (slug: string | null) => void;
  /** Appelé quand le visiteur change de salle. */
  onPiece?: (slug: string | null) => void;
  mouvementReduit?: boolean;
}

const MUR = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.9 });

function creerMur(b: Boite, hauteur: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.maxX - b.minX, hauteur, b.maxZ - b.minZ), MUR);
  mesh.position.set((b.minX + b.maxX) / 2, hauteur / 2, (b.minZ + b.maxZ) / 2);
  return mesh;
}

/** Tableau : cadre doré + toile (texture générée, sinon couleur unie). */
export function creerTableau(t: Tableau): THREE.Group {
  const groupe = new THREE.Group();
  groupe.name = t.slug;
  groupe.userData.slug = t.slug;
  groupe.position.set(t.x, HAUTEUR_TABLEAUX, t.z);
  groupe.rotation.y = t.rotationY;
  const cadre = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.15, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xb8860b, metalness: 0.4, roughness: 0.5 }),
  );
  const texture = textureTableau(t.slug, t.titre, t.annee);
  const toile = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.95),
    new THREE.MeshStandardMaterial(texture ? { map: texture } : { color: couleurDepuisSlug(t.slug) }),
  );
  toile.position.z = 0.035;
  groupe.add(cadre, toile);
  return groupe;
}

/** Monte la visite 3D du musée dans `conteneur`. */
export function creerVisite3D(conteneur: HTMLElement, plan: PlanMusee, options: Options = {}): Visite3D {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);

  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 100);
  camera.rotation.order = 'YXZ';
  let position = { x: plan.depart.x, z: plan.depart.z };
  let vue: Vue = { angle: plan.depart.angle, tangage: 0 };

  scene.add(new THREE.HemisphereLight(0xffffff, 0x44403c, 1.4));

  const longueur = plan.pieces.reduce((max, p) => Math.max(max, p.x + p.largeur), 0);
  const profondeurMax = plan.pieces.reduce((max, p) => Math.max(max, p.profondeur), 0);
  const plafond = new THREE.Mesh(
    new THREE.PlaneGeometry(longueur + 1, profondeurMax + 1),
    new THREE.MeshStandardMaterial({ color: 0xf5f5f4, side: THREE.DoubleSide }),
  );
  plafond.rotation.x = Math.PI / 2;
  plafond.position.set(longueur / 2, plan.hauteur, 0);
  scene.add(plafond);

  for (const piece of plan.pieces) {
    const sol = new THREE.Mesh(
      new THREE.PlaneGeometry(piece.largeur, piece.profondeur),
      new THREE.MeshStandardMaterial({ color: piece.couleurSol, roughness: 0.95 }),
    );
    sol.rotation.x = -Math.PI / 2;
    sol.position.set(piece.x + piece.largeur / 2, 0, 0);
    const lumiere = new THREE.PointLight(0xffffff, 12, 14);
    lumiere.position.set(piece.x + piece.largeur / 2, plan.hauteur - 0.3, 0);
    scene.add(sol, lumiere);
  }

  const murs = plan.murs.map((b) => creerMur(b, plan.hauteur));
  const tableaux = plan.tableaux.map(creerTableau);
  const piedestaux = plan.piedestaux.map(creerPiedestal);
  scene.add(...murs, ...tableaux, ...piedestaux);
  const visables = [...murs, ...tableaux, ...piedestaux];
  // Décor fixe : matrices calculées une fois pour que la visée marche dès la première image.
  scene.updateMatrixWorld();
  const sculptures = piedestaux.flatMap((g) => g.children.filter((c) => c.userData.oeuvre === true));

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%' });
  conteneur.appendChild(canvas);

  const touches = new Set<string>();
  // Une pression brève (relâchée avant l'image suivante) fait quand même un pas.
  const nouvelles = new Set<string>();
  const aRelacher = new Set<string>();
  const rayon = new THREE.Raycaster();
  let cible: string | null = null;
  let piece: string | null = null;

  const placerCamera = () => {
    camera.position.set(position.x, HAUTEUR_YEUX, position.z);
    camera.rotation.set(vue.tangage, vue.angle, 0);
    camera.updateMatrixWorld();
  };

  const horloge = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(horloge.getDelta(), 0.1);
    position = deplacer(position, vecteurDeplacement(touches, vue.angle, VITESSE * dt), plan.obstacles);
    nouvelles.clear();
    for (const code of aRelacher) touches.delete(code);
    aRelacher.clear();
    placerCamera();
    if (!options.mouvementReduit) for (const s of sculptures) s.rotation.y += dt * 0.5;

    const visee = oeuvreVisee(rayon, camera, visables);
    if (visee !== cible) {
      cible = visee;
      options.onCible?.(cible);
    }
    const ici = pieceA(plan, position.x, position.z)?.slug ?? piece;
    if (ici !== piece) {
      piece = ici;
      options.onPiece?.(piece);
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
    touche(code, enfoncee) {
      if (!TOUCHES_DEPLACEMENT.has(code)) return false;
      if (enfoncee) {
        if (!touches.has(code)) nouvelles.add(code);
        touches.add(code);
      } else if (nouvelles.has(code)) aRelacher.add(code);
      else touches.delete(code);
      return true;
    },
    relacher() {
      touches.clear();
      nouvelles.clear();
      aRelacher.clear();
    },
    regarder(mouvementX, mouvementY) {
      vue = orienter(vue, mouvementX, mouvementY);
    },
    viser(x, y) {
      placerCamera();
      return oeuvreVisee(rayon, camera, visables, new THREE.Vector2(x, y));
    },
    dispose() {
      renderer.setAnimationLoop(null);
      scene.traverse((objet) => {
        if (objet instanceof THREE.Mesh) {
          objet.geometry.dispose();
          const materiau = objet.material as THREE.MeshStandardMaterial;
          materiau.map?.dispose();
          if (materiau !== MUR) materiau.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
