import { useEffect, useRef, useState } from 'react';
import type { SurpriseMarine } from './surprises';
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
  /** Appelé quand l'utilisateur clique un musée sur la planète. */
  onMusee?: (id: string) => void;
  /** Appelé au clic sur un océan à surprise, avec la position cliquée (lon, lat). */
  onSurprise?: (id: SurpriseMarine, ou: [number, number]) => void;
  className?: string;
}

export default function Planete({
  onControle,
  onRotationManuelle,
  onMusee,
  onSurprise,
  className = 'h-full w-full',
}: Readonly<Props>) {
  const conteneur = useRef<HTMLDivElement>(null);
  const [indisponible, setIndisponible] = useState(false);
  // Toujours la dernière version du rappel, sans relancer la scène.
  const rappel = useRef(onControle);
  rappel.current = onControle;
  const rappelRotation = useRef(onRotationManuelle);
  rappelRotation.current = onRotationManuelle;
  const rappelMusee = useRef(onMusee);
  rappelMusee.current = onMusee;

  const rappelSurprise = useRef(onSurprise);
  rappelSurprise.current = onSurprise;

  useEffect(() => {
    const el = conteneur.current;
    if (!el || indisponible) return;
    if (!webglDisponible()) {
      setIndisponible(true);
      return;
    }

    let scene: ReturnType<typeof creerScenePlanete>;
    try {
      scene = creerScenePlanete(el, {
        onRotationManuelle: () => rappelRotation.current?.(),
        onContextePerdu: () => setIndisponible(true),
        onSurprise: (id, ou) => rappelSurprise.current?.(id, ou),
        onMusee: (id) => rappelMusee.current?.(id),
      });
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
  }, [indisponible]);

  if (indisponible) {
    return (
      <p role="alert" className="jouet-panneau m-4 max-w-md p-4">
        La planète en 3D est indisponible. Tu peux toujours ouvrir les musées depuis la liste des
        continents.
      </p>
    );
  }

  return (
    <div
      ref={conteneur}
      data-testid="planete"
      role="img"
      aria-label="Planète en 3D avec sept continents et cinq musées. Les musées sont aussi accessibles depuis la liste des continents."
      className={`overflow-hidden ${className}`}
    />
  );
}
