import { useEffect, useRef, useState } from 'react';
import { webglDisponible } from '../../components/planete/Planete';
import { type Salle3D, creerSalle3D } from '../scene3d/creerSalle3D';
import type { Oeuvre, PlacementObjet3D, ThemeSalle } from '../types';
import { BOUTON } from './styles';

interface Props {
  objets: readonly PlacementObjet3D[];
  oeuvres: readonly Oeuvre[];
  theme: ThemeSalle;
  onOuvrir: (slug: string) => void;
}

const mouvementReduit = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Œuvres 3D sur des piédestaux, cliquables. Chargé à la demande (React.lazy) :
 * three.js reste hors du bundle principal. La liste de boutons à côté du canvas
 * donne le même accès au clavier et aux lecteurs d'écran.
 */
export default function ScenePiedestaux3D({ objets, oeuvres, theme, onOuvrir }: Readonly<Props>) {
  const conteneur = useRef<HTMLDivElement>(null);
  const salle = useRef<Salle3D | null>(null);
  const [indisponible, setIndisponible] = useState(false);
  const rappel = useRef(onOuvrir);
  rappel.current = onOuvrir;

  const titres = new Map(oeuvres.map((o) => [o.slug, o.titre]));
  const visibles = objets.filter((o) => titres.has(o.slug));

  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    if (!webglDisponible()) {
      setIndisponible(true);
      return;
    }
    let scene: Salle3D;
    try {
      scene = creerSalle3D(el, objets, {
        onSelection: (slug) => rappel.current(slug),
        fond: theme.fond,
        mouvementReduit: mouvementReduit(),
      });
    } catch {
      setIndisponible(true);
      return;
    }
    salle.current = scene;
    const ajuster = () => scene.redimensionner(el.clientWidth, el.clientHeight);
    ajuster();
    const observateur = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ajuster);
    observateur?.observe(el);
    return () => {
      observateur?.disconnect();
      salle.current = null;
      scene.dispose();
    };
  }, [objets, theme.fond]);

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
      {indisponible ? (
        <p role="alert" className="rounded border border-amber-400 bg-amber-50 p-4 text-amber-900">
          La vue 3D n'est pas disponible sur ce navigateur (WebGL désactivé). Utilisez la liste des œuvres.
        </p>
      ) : (
        <div
          ref={conteneur}
          data-testid="scene-3d"
          role="img"
          aria-label={`Salle en 3D : ${visibles.map((o) => titres.get(o.slug)).join(', ')} sur des piédestaux`}
          className="h-[60vh] min-h-80 overflow-hidden rounded-xl"
        />
      )}
      <nav aria-label="Œuvres en 3D">
        <ul className="flex list-none flex-col gap-2 p-0">
          {visibles.map((objet) => (
            <li key={objet.slug}>
              <button
                type="button"
                onClick={() => onOuvrir(objet.slug)}
                onFocus={() => salle.current?.surligner(objet.slug)}
                onBlur={() => salle.current?.surligner(null)}
                onMouseEnter={() => salle.current?.surligner(objet.slug)}
                onMouseLeave={() => salle.current?.surligner(null)}
                className={`${BOUTON} flex w-full items-center gap-3 text-left`}
              >
                <span
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 rounded-full"
                  style={{ background: `#${objet.couleur.toString(16).padStart(6, '0')}` }}
                />
                {titres.get(objet.slug)}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
