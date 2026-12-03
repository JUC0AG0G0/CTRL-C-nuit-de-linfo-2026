import { useEffect, useRef, useState } from 'react';
import { type ControlePlanete, creerScenePlanete } from './creerPlanete';

/** Vrai si le navigateur peut créer un contexte WebGL. */
export function webglDisponible(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

interface Props {
  /** Reçoit les commandes de navigation quand la scène est prête (null au démontage). */
  onControle?: (controle: ControlePlanete | null) => void;
  /** Appelé quand l'utilisateur fait tourner la planète à la main. */
  onRotationManuelle?: () => void;
  className?: string;
}

export default function Planete({ onControle, onRotationManuelle, className = 'h-full w-full' }: Readonly<Props>) {
  const conteneur = useRef<HTMLDivElement>(null);
  const [indisponible, setIndisponible] = useState(false);
  // Toujours la dernière version du rappel, sans relancer la scène.
  const rappel = useRef(onControle);
  rappel.current = onControle;
  const rappelRotation = useRef(onRotationManuelle);
  rappelRotation.current = onRotationManuelle;

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    if (!webglDisponible()) {
      setIndisponible(true);
      return;
    }

    let scene: ReturnType<typeof creerScenePlanete>;
    try {
      scene = creerScenePlanete(el, { onRotationManuelle: () => rappelRotation.current?.() });
    } catch {
      setIndisponible(true);
      return;
    }

    const ajuster = () => scene.redimensionner(el.clientWidth, el.clientHeight);
    ajuster();
    const observateur = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ajuster);
    observateur?.observe(el);
    window.addEventListener('resize', ajuster);
    rappel.current?.(scene);

    return () => {
      rappel.current?.(null);
      observateur?.disconnect();
      window.removeEventListener('resize', ajuster);
      scene.dispose();
    };
  }, []);

  if (indisponible) {
    return (
      <p role="alert" className="m-4 rounded border border-amber-400 bg-amber-50 p-4 text-amber-900">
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
      className={`overflow-hidden ${className}`}
    />
  );
}
