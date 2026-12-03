import { type KeyboardEvent, useEffect, useId, useRef } from 'react';
import type { Oeuvre, ThemeSalle } from '../types';
import { BOUTON, libelleAnnee } from './styles';

interface Props {
  oeuvre: Oeuvre | null;
  chargement?: boolean;
  theme: ThemeSalle;
  onFermer: () => void;
}

/** Fiche détail d'une œuvre, en fenêtre modale (Échap ou bouton pour fermer). */
export default function FicheOeuvre({ oeuvre, chargement = false, theme, onFermer }: Readonly<Props>) {
  if (!oeuvre) return null;
  return <Fenetre oeuvre={oeuvre} chargement={chargement} theme={theme} onFermer={onFermer} />;
}

function Fenetre({ oeuvre, chargement, theme, onFermer }: Readonly<Props & { oeuvre: Oeuvre }>) {
  const titre = useId();
  const fermer = useRef<HTMLButtonElement>(null);

  // Focus sur « Fermer » à l'ouverture, puis retour à l'élément d'origine.
  useEffect(() => {
    const origine = document.activeElement as HTMLElement | null;
    fermer.current?.focus();
    return () => origine?.focus();
  }, []);

  const clavier = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onFermer();
    } else if (e.key === 'Tab') {
      // Le focus reste dans la fenêtre : un seul élément focalisable.
      e.preventDefault();
      fermer.current?.focus();
    }
  };

  const details: [string, string | null | undefined][] = [
    ['Année', libelleAnnee(oeuvre.annee)],
    ['Origine', oeuvre.origine],
    ['Domaine', oeuvre.domaine],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titre}
        aria-busy={chargement}
        onKeyDown={clavier}
        className="max-h-full w-full max-w-xl overflow-y-auto rounded-2xl border border-white/15 p-6 shadow-2xl"
        style={{ background: theme.mur, color: theme.texte }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titre} className="text-2xl font-bold">
            {oeuvre.titre}
          </h2>
          <button ref={fermer} type="button" onClick={onFermer} className={BOUTON}>
            Fermer
          </button>
        </div>
        {oeuvre.rare && (
          <p className="mt-2 inline-block rounded-full px-3 py-0.5 text-sm font-bold text-black" style={{ background: theme.accent }}>
            Œuvre rare
          </p>
        )}
        {oeuvre.imageUrl && (
          <img src={oeuvre.imageUrl} alt={oeuvre.imageAlt ?? ''} className="mt-4 w-full rounded-lg" />
        )}
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {details
            .filter(([, valeur]) => valeur)
            .map(([nom, valeur]) => (
              <div key={nom} className="contents">
                <dt className="font-semibold opacity-80">{nom}</dt>
                <dd>{valeur}</dd>
              </div>
            ))}
        </dl>
        <p className="mt-4 leading-relaxed">{oeuvre.description || oeuvre.resume}</p>
        {chargement && <p className="mt-2 text-sm opacity-70">Chargement de la fiche complète…</p>}
      </div>
    </div>
  );
}
