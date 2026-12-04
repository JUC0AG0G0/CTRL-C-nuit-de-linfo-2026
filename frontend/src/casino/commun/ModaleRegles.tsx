import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import { museeParSlug } from '../musees';
import { REGLES_JEUX } from '../regles-jeux';
import type { SlugMusee } from '../types';

interface Props {
  slug: SlugMusee;
  ouverte: boolean;
  onFermer: () => void;
}

// Échap ne ferme que la modale : une fenêtre derrière elle (fiche d'un musée) ne doit pas l'entendre.
function retenirEchap(e: KeyboardEvent) {
  if (e.key === 'Escape') e.stopPropagation();
}

/** Règles d'un jeu dans une vraie modale : `<dialog>` gère le fond, le focus et Échap. */
export default function ModaleRegles({ slug, ouverte, onFermer }: Readonly<Props>) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const titreId = useId();
  const { but, etapes, astuce } = REGLES_JEUX[slug];

  useEffect(() => {
    const element = dialogue.current;
    if (!element || element.open === ouverte) return;
    if (ouverte) element.showModal();
    else element.close();
  }, [ouverte]);

  return (
    // `onClose` resynchronise l'état quand le navigateur ferme la modale lui-même (Échap).
    <dialog
      ref={dialogue}
      aria-labelledby={titreId}
      onClose={onFermer}
      onKeyDown={retenirEchap}
      className="modale-regles jouet-panneau jouet-apparition m-auto max-h-[85dvh] w-[min(26rem,calc(100%-2rem))] flex-col overflow-hidden p-0 open:flex"
    >
      {/* Seul le contenu défile : le bouton reste visible. */}
      <div className="min-h-0 overflow-y-auto px-5 pt-4">
        <h2 id={titreId} className="m-0 text-2xl leading-tight font-bold">
          Règles : {museeParSlug(slug)?.jeu}
        </h2>
        <p className="mt-3 mb-0 font-semibold">{but}</p>
        <ol className="mt-3 mb-0 list-decimal pl-5 leading-snug">
          {etapes.map((etape) => (
            <li key={etape} className="mt-2">
              {etape}
            </li>
          ))}
        </ol>
        {astuce && <p className="mt-4 mb-0 text-sm">Astuce : {astuce}</p>}
      </div>
      <button type="button" onClick={onFermer} className="jouet-bouton mx-5 my-5 shrink-0 px-4 py-2">
        J’ai compris
      </button>
    </dialog>
  );
}
