import { useEffect, useRef, useState } from 'react';
import { webglDisponible } from './webgl';
import { type ControleMusee, type OptionsSceneMusee, creerSceneMusee } from './creerScene';

interface Props extends Omit<OptionsSceneMusee, 'hasard'> {
  /** Reçoit les commandes quand la scène est prête (null au démontage). */
  onControle?: (controle: ControleMusee | null) => void;
}

/** Monte la scène 3D d'un intérieur de musée ; message de repli si WebGL est indisponible. */
export default function SceneMusee({ plan, sculptures, decor, onControle, ...rappels }: Readonly<Props>) {
  const conteneur = useRef<HTMLDivElement>(null);
  const [indisponible, setIndisponible] = useState(false);
  // Toujours les derniers rappels, sans recréer la scène.
  const courants = useRef({ onControle, ...rappels });
  courants.current = { onControle, ...rappels };

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    if (!webglDisponible()) {
      setIndisponible(true);
      return;
    }
    let scene: ReturnType<typeof creerSceneMusee>;
    try {
      scene = creerSceneMusee(el, {
        plan,
        sculptures,
        decor,
        onOeuvre: (slug) => courants.current.onOeuvre?.(slug),
        onArrivee: (slug) => courants.current.onArrivee?.(slug),
        onZone: (nom) => courants.current.onZone?.(nom),
        onAnnonce: (texte) => courants.current.onAnnonce?.(texte),
        onFondClique: () => courants.current.onFondClique?.(),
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
    courants.current.onControle?.(scene);
    return () => {
      courants.current.onControle?.(null);
      observateur?.disconnect();
      window.removeEventListener('resize', ajuster);
      scene.dispose();
    };
  }, [plan, sculptures, decor]);

  if (indisponible) {
    return (
      <p role="alert" className="jouet-panneau m-4 max-w-md p-4">
        Impossible d’afficher le musée en 3D : WebGL n’est pas disponible sur ce navigateur. Tu peux quand même
        découvrir toutes les œuvres grâce à la liste.
      </p>
    );
  }

  return <div ref={conteneur} data-testid="scene-musee" className="h-full w-full overflow-hidden" />;
}
