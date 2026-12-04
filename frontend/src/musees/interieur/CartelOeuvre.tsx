import { useEffect, useRef } from 'react';
import type { Oeuvre } from './types';

interface Props {
  oeuvre: Oeuvre;
  onFermer: () => void;
  /** L'objet 3D est affiché (il tourne seul et se fait glisser) ; faux si la 3D est indisponible. */
  tourne?: boolean;
  referenceInventaire?: string;
  referenceManquante?: boolean;
  onOuvrirEnquete?: () => void;
}

/** Cartel d'une œuvre inspectée : titre, année, domaine, résumé, description et aide pour l'objet 3D. */
export default function CartelOeuvre({
  oeuvre,
  onFermer,
  tourne = false,
  referenceInventaire,
  referenceManquante,
  onOuvrirEnquete,
}: Readonly<Props>) {
  const carte = useRef<HTMLElement>(null);
  const titreId = `cartel-${oeuvre.slug}`;

  useEffect(() => {
    carte.current?.focus();
  }, [oeuvre.slug]);

  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer();
    };
    window.addEventListener('keydown', auClavier);
    return () => window.removeEventListener('keydown', auClavier);
  }, [onFermer]);

  return (
    <section
      key={oeuvre.slug}
      ref={carte}
      role="dialog"
      aria-labelledby={titreId}
      tabIndex={-1}
      data-panneau
      className="jouet-panneau jouet-apparition absolute inset-x-3 bottom-3 z-20 flex max-h-[46vh] flex-col outline-none md:inset-x-auto md:top-1/2 md:right-5 md:bottom-auto md:max-h-[84vh] md:w-[24rem] md:-translate-y-1/2"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 rounded-t-[1.3rem] border-b-[3px] border-[var(--encre)] bg-[var(--soleil)] px-4 py-3">
        <div className="flex flex-wrap gap-2">
          <span className="jouet-pastille bg-white text-sm">{oeuvre.annee}</span>
          <span className="jouet-pastille bg-white text-sm">{oeuvre.domaine}</span>
          <span className="jouet-pastille bg-[#9b6cf0] text-sm text-white">Anticipation</span>
        </div>
        <button
          type="button"
          onClick={onFermer}
          aria-label="Fermer l’œuvre"
          className="jouet-bouton grid h-10 w-10 shrink-0 place-items-center p-0 text-lg leading-none"
        >
          ✕
        </button>
      </div>

      {/* Seul le contenu défile : le panneau posé sur la 3D ne défile pas lui-même. */}
      <div className="min-h-0 overflow-y-auto px-5 pt-4 pb-5">
        <h2 id={titreId} className="m-0 text-2xl leading-tight font-bold">
          {oeuvre.titre}
        </h2>
        <p className="mt-3 mb-0 font-semibold">{oeuvre.resume}</p>
        <p className="mt-2 mb-0 leading-relaxed">{oeuvre.description}</p>

        {referenceManquante ? (
          <div className="mt-4 rounded-2xl border-2 border-[var(--encre)] bg-white p-3">
            <p className="m-0 font-bold">Inventaire : ?</p>
            <p className="m-0 text-sm">Cette fiche n’a pas de numéro. Vérifie le catalogue du défi Data Detective.</p>
            <button type="button" className="jouet-bouton mt-2 px-3 py-2 text-sm" onClick={onOuvrirEnquete}>
              Ouvrir l’enquête
            </button>
          </div>
        ) : (
          referenceInventaire && <p className="mt-4 mb-0 font-semibold">Inventaire : <code>{referenceInventaire}</code></p>
        )}

        {tourne && (
          <p className="mt-4 mb-0 text-sm opacity-80">L’œuvre tourne toute seule : fais-la glisser pour la regarder sous un autre angle.</p>
        )}
      </div>
    </section>
  );
}
