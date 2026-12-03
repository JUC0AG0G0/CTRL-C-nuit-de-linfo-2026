import type { CSSProperties, KeyboardEvent } from 'react';
import type { Oeuvre, PlacementMur } from '../types';
import CadreOeuvre from './CadreOeuvre';

interface Props {
  oeuvres: readonly Oeuvre[];
  placements: readonly PlacementMur[];
  colonnes: number;
  accent: string;
  onOuvrir: (slug: string) => void;
}

interface Accroche {
  oeuvre: Oeuvre;
  placement?: PlacementMur;
}

/** Œuvres placées par la config d'abord, puis les autres (ajoutées par l'API) à la suite. */
export function accrocher(oeuvres: readonly Oeuvre[], placements: readonly PlacementMur[]): Accroche[] {
  const parSlug = new Map(oeuvres.map((o) => [o.slug, o]));
  const placees: Accroche[] = placements.flatMap((placement) => {
    const oeuvre = parSlug.get(placement.slug);
    return oeuvre ? [{ oeuvre, placement }] : [];
  });
  const dejaPlacees = new Set(placees.map((a) => a.oeuvre.slug));
  return [...placees, ...oeuvres.filter((o) => !dejaPlacees.has(o.slug)).map((oeuvre) => ({ oeuvre }))];
}

/** Index de la case à atteindre au clavier, ou null si la touche ne déplace pas. */
export function caseSuivante(touche: string, index: number, total: number): number | null {
  switch (touche) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (index + 1) % total;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (index - 1 + total) % total;
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return null;
  }
}

/** Mur 2D : les œuvres accrochées sur une grille, navigables aux flèches. */
export default function MurOeuvres({ oeuvres, placements, colonnes, accent, onOuvrir }: Readonly<Props>) {
  const accroches = accrocher(oeuvres, placements);

  const naviguer = (e: KeyboardEvent<HTMLUListElement>) => {
    const boutons = Array.from(e.currentTarget.querySelectorAll('button'));
    const index = boutons.indexOf(document.activeElement as HTMLButtonElement);
    const cible = index < 0 ? null : caseSuivante(e.key, index, boutons.length);
    if (cible === null) return;
    e.preventDefault();
    boutons[cible].focus();
  };

  if (accroches.length === 0) {
    return <p className="p-6 text-center opacity-80">Aucune œuvre n'est encore accrochée dans cette salle.</p>;
  }

  return (
    <ul
      aria-label="Mur des œuvres (flèches pour passer d'une œuvre à l'autre)"
      onKeyDown={naviguer}
      className="grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-[repeat(var(--colonnes),minmax(0,1fr))]"
      style={{ '--colonnes': colonnes } as CSSProperties}
    >
      {accroches.map(({ oeuvre, placement }) => (
        <li
          key={oeuvre.slug}
          className={placement ? 'sm:[grid-column:var(--colonne)] sm:[grid-row:var(--ligne)]' : undefined}
          style={
            placement &&
            ({
              '--colonne': `${placement.colonne} / span ${placement.largeur ?? 1}`,
              '--ligne': placement.ligne,
            } as CSSProperties)
          }
        >
          <CadreOeuvre oeuvre={oeuvre} accent={accent} onOuvrir={onOuvrir} />
        </li>
      ))}
    </ul>
  );
}
