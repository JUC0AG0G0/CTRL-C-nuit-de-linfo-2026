import { useEffect, useRef } from 'react';
import type { CommandeInspection } from './inspection';
import type { Oeuvre } from './types';

interface Props {
  oeuvre: Oeuvre;
  onFermer: () => void;
  /** Commandes de rotation et de zoom (absentes si la 3D est indisponible). */
  onCommande?: (c: CommandeInspection) => void;
}

const COMMANDES: readonly { c: CommandeInspection; texte: string; libelle: string }[] = [
  { c: 'gauche', texte: '◀', libelle: 'Tourner vers la gauche' },
  { c: 'haut', texte: '▲', libelle: 'Tourner vers le haut' },
  { c: 'bas', texte: '▼', libelle: 'Tourner vers le bas' },
  { c: 'droite', texte: '▶', libelle: 'Tourner vers la droite' },
  { c: 'plus', texte: '+', libelle: 'Zoomer' },
  { c: 'moins', texte: '−', libelle: 'Dézoomer' },
];

/** Cartel d'une œuvre inspectée : titre, année, domaine, résumé, description et commandes de l'objet 3D. */
export default function CartelOeuvre({ oeuvre, onFermer, onCommande }: Readonly<Props>) {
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

        {onCommande && (
          <div className="mt-4">
            <p className="m-0 mb-2 text-sm opacity-80">Fais glisser l’œuvre pour la tourner, ou utilise ces boutons :</p>
            <div className="flex flex-wrap gap-2">
              {COMMANDES.map(({ c, texte, libelle }) => (
                <button
                  key={c}
                  type="button"
                  aria-label={libelle}
                  title={libelle}
                  onClick={() => onCommande(c)}
                  className="jouet-bouton grid h-10 w-10 place-items-center p-0"
                >
                  {texte}
                </button>
              ))}
              <button type="button" onClick={() => onCommande('recentrer')} className="jouet-bouton h-10 px-3 text-sm">
                Recentrer
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
