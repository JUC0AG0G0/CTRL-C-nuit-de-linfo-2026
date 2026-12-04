import * as THREE from 'three';
import { creerAstronaute } from './creerAstronaute';

const DUREE_PIVOT_MS = 800;
const ANGLE_INITIAL = THREE.MathUtils.degToRad(12);
const ANGLE_FINAL = THREE.MathUtils.degToRad(182);

export function creerSceneAstronaute() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const { groupe, forme, materiaux } = creerAstronaute();
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-0.355, 0.355, 0.355, -0.355, 0.01, 10);
  camera.position.set(0, 0.34, 3);
  camera.lookAt(0, 0.285, 0);

  const principale = new THREE.DirectionalLight(0xffedcd, 2.45);
  principale.position.set(-2, 4, 3);
  const contour = new THREE.DirectionalLight(0x8cbcff, 1.65);
  contour.position.set(3, 0, -3);
  groupe.rotation.y = ANGLE_INITIAL;
  scene.add(groupe, new THREE.AmbientLight(0xdce6ff, 1.65), principale, contour);

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const rendre = () => renderer.render(scene, camera);
  let image = 0;

  return {
    canvas,
    redimensionner(taille: number) {
      if (taille <= 0) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
      renderer.setSize(taille, taille, false);
      rendre();
    },
    tourner() {
      cancelAnimationFrame(image);
      const debut = performance.now();
      const animer = (instant: number) => {
        const ecoule = instant - debut;
        const progression = THREE.MathUtils.smootherstep(ecoule, 0, DUREE_PIVOT_MS);
        groupe.rotation.y = THREE.MathUtils.lerp(ANGLE_INITIAL, ANGLE_FINAL, progression);
        rendre();
        if (ecoule < DUREE_PIVOT_MS) image = requestAnimationFrame(animer);
      };
      image = requestAnimationFrame(animer);
    },
    dispose() {
      cancelAnimationFrame(image);
      forme.dispose();
      materiaux.forEach((materiau) => materiau.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export type SceneAstronaute = ReturnType<typeof creerSceneAstronaute>;
