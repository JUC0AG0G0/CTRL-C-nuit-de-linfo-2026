import type { Oeuvre } from '../types';
import { FOCUS, libelleAnnee } from './styles';

interface Props {
  oeuvre: Oeuvre;
  accent: string;
  onOuvrir: (slug: string) => void;
}

/** Œuvre accrochée au mur : un bouton qui ouvre sa fiche. */
export default function CadreOeuvre({ oeuvre, accent, onOuvrir }: Readonly<Props>) {
  const annee = libelleAnnee(oeuvre.annee);
  return (
    <button
      type="button"
      onClick={() => onOuvrir(oeuvre.slug)}
      aria-label={`${oeuvre.titre}, ${annee}${oeuvre.rare ? ', œuvre rare' : ''} : voir la fiche`}
      className={`group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-md border-8 bg-black/30 text-left shadow-lg transition-transform hover:-translate-y-1 motion-reduce:transition-none ${FOCUS}`}
      style={{ borderColor: accent }}
    >
      {oeuvre.imageUrl ? (
        <img src={oeuvre.imageUrl} alt={oeuvre.imageAlt ?? ''} className="aspect-[4/3] w-full object-cover" />
      ) : (
        <span
          aria-hidden="true"
          className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-white/10 to-white/0 text-5xl font-bold opacity-80"
        >
          {oeuvre.titre.charAt(0)}
        </span>
      )}
      <span className="flex flex-1 flex-col gap-1 p-3">
        <span className="font-semibold leading-tight">{oeuvre.titre}</span>
        <span className="text-sm opacity-80">
          {annee}
          {oeuvre.rare && (
            <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-bold text-black" style={{ background: accent }}>
              Rare
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
