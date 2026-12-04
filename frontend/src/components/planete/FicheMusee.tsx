import { type ReactNode, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { CONTINENTS } from './continents';
import type { Musee } from './musees';

interface Props {
  musee: Musee;
  onFermer: () => void;
  /** Adresse de l'intérieur du musée, s'il est visitable. */
  lienEntree?: string;
  /** Entrée animée (plongeon et nuages) ; sans elle, le lien mène directement au musée. */
  onEntrer?: () => void;
  /** Contenu ajouté sous la présentation (le jeu du casino, par exemple). */
  children?: ReactNode;
}

const enHex = (couleur: number) => `#${couleur.toString(16).padStart(6, '0')}`;

/** Fiche d'un musée : nom, lieu, présentation et entrée. */
export default function FicheMusee({ musee, onFermer, lienEntree, onEntrer, children }: Readonly<Props>) {
  const carte = useRef<HTMLElement>(null);
  const titreId = `fiche-${musee.id}`;
  const continent = CONTINENTS.find((c) => c.id === musee.continent)?.nom ?? '';

  // La fiche prend le focus à l'ouverture, pour les lecteurs d'écran et le clavier.
  useEffect(() => {
    carte.current?.focus();
  }, [musee.id]);

  // Échap ferme la fiche.
  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer();
    };
    window.addEventListener('keydown', auClavier);
    return () => window.removeEventListener('keydown', auClavier);
  }, [onFermer]);

  return (
    <section
      key={musee.id}
      ref={carte}
      role="dialog"
      aria-labelledby={titreId}
      tabIndex={-1}
      className="jouet-panneau jouet-apparition absolute inset-x-3 bottom-3 z-20 flex max-h-[52vh] flex-col outline-none md:inset-x-auto md:top-1/2 md:right-5 md:bottom-auto md:max-h-[82vh] md:w-[23rem] md:-translate-y-1/2"
    >
      <div
        className="flex shrink-0 items-center justify-between gap-3 rounded-t-[1.3rem] border-b-[3px] border-[var(--encre)] px-4 py-3"
        style={{ backgroundColor: enHex(musee.couleur) }}
      >
        <span className="jouet-pastille bg-white text-sm">{continent}</span>
        <button
          type="button"
          onClick={onFermer}
          aria-label="Fermer la fiche"
          className="jouet-bouton grid h-10 w-10 place-items-center p-0 text-lg leading-none"
        >
          ✕
        </button>
      </div>

      {/* Seul le contenu défile : le bandeau et le bouton de fermeture restent visibles. */}
      <div className="min-h-0 overflow-y-auto px-5 pt-4 pb-5">
        <h2 id={titreId} className="m-0 text-2xl leading-tight font-bold">
          {musee.nom}
        </h2>
        <p className="mt-1 mb-0 font-semibold opacity-80">
          <span aria-hidden="true">📍 </span>
          {musee.ville}, {musee.pays}
        </p>
        <p className="mt-3 mb-0 text-base leading-relaxed">{musee.description}</p>

        {lienEntree && (
          <Link
            to={lienEntree}
            onClick={(e) => {
              if (!onEntrer) return;
              e.preventDefault();
              onEntrer();
            }}
            className="jouet-bouton mt-5 block bg-[var(--soleil)] px-4 py-3 text-center font-bold no-underline"
          >
            <span aria-hidden="true">🏛️ </span>Visiter le musée en 3D
          </Link>
        )}
        {children}
      </div>
    </section>
  );
}
