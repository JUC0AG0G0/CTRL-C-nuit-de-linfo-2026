import { useEffect, useRef, useState } from 'react';
import { creerScenePlanete } from './creerPlanete';

/** Vrai si le navigateur peut créer un contexte WebGL. */
export function webglDisponible(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export default function Planete() {
  const conteneur = useRef<HTMLDivElement>(null);
  const [indisponible, setIndisponible] = useState(false);

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    if (!webglDisponible()) {
      setIndisponible(true);
      return;
    }

    let scene: ReturnType<typeof creerScenePlanete>;
    try {
      scene = creerScenePlanete(el);
    } catch {
      setIndisponible(true);
      return;
    }

    const ajuster = () => scene.redimensionner(el.clientWidth, el.clientHeight);
    ajuster();
    const observateur = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(ajuster) : null;
    observateur?.observe(el);
    window.addEventListener('resize', ajuster);

    return () => {
      observateur?.disconnect();
      window.removeEventListener('resize', ajuster);
      scene.dispose();
    };
  }, []);

  if (indisponible) {
    return (
      <p role="alert" className="rounded border border-amber-400 bg-amber-50 p-4 text-amber-900">
        Impossible d'afficher la planète en 3D : WebGL n'est pas disponible sur ce navigateur ou cet
        appareil. Essayez un navigateur récent ou activez l'accélération matérielle.
      </p>
    );
  }

  return (
    <div
      ref={conteneur}
      data-testid="planete"
      role="img"
      aria-label="Planète low-poly en 3D avec cinq continents : Afrique, Amérique du Nord, Amérique du Sud, Asie et Europe"
      className="h-[70vh] min-h-80 w-full overflow-hidden rounded-lg"
    />
  );
}
