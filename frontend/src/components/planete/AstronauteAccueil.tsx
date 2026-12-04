import { useEffect, useRef, useState } from 'react';
import { mouvementReduit } from '../mouvementReduit';
import { creerSceneAstronaute, type SceneAstronaute } from './creerSceneAstronaute';

export default function AstronauteAccueil({ depart }: Readonly<{ depart: boolean }>) {
  const conteneur = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<SceneAstronaute | null>(null);

  useEffect(() => {
    const element = conteneur.current;
    if (!element || !window.WebGL2RenderingContext) return;

    let rendu: SceneAstronaute;
    try {
      rendu = creerSceneAstronaute();
    } catch {
      return;
    }

    const ajuster = () => rendu.redimensionner(element.clientWidth);
    element.appendChild(rendu.canvas);
    ajuster();
    const observateur = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ajuster);
    observateur?.observe(element);
    window.addEventListener('resize', ajuster);
    setScene(rendu);

    let libere = false;
    const liberer = () => {
      if (libere) return;
      libere = true;
      observateur?.disconnect();
      window.removeEventListener('resize', ajuster);
      rendu.canvas.removeEventListener('webglcontextlost', perdreContexte);
      rendu.dispose();
    };
    const perdreContexte = () => {
      liberer();
      setScene(null);
    };
    rendu.canvas.addEventListener('webglcontextlost', perdreContexte);
    return liberer;
  }, []);

  useEffect(() => {
    if (depart && !mouvementReduit()) scene?.tourner();
  }, [depart, scene]);

  return <div ref={conteneur} className="accueil__rendu" />;
}
