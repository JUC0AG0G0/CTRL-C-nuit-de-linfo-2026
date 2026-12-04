interface Props {
  valeur?: number;
  cache?: boolean;
}

/** Cases (0 à 8, de gauche à droite et de haut en bas, grille 3 × 3) où se posent les points de chaque face. */
export const POINTS: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const CASES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const FORME = 'inline-grid size-12 shrink-0 grid-cols-3 grid-rows-3 place-items-center rounded-xl border-[3px] border-[var(--encre)] p-1';

/** Dé à six faces ; caché, il ne révèle rien, ni à l'écran ni aux lecteurs d'écran. */
export default function De({ valeur, cache = false }: Readonly<Props>) {
  if (valeur === undefined || cache) {
    return (
      <span role="img" aria-label="Dé caché" className={`${FORME} bg-[var(--encre)]`}>
        <span aria-hidden="true" className="col-start-2 row-start-2 text-lg font-bold text-[var(--soleil)]">
          ?
        </span>
      </span>
    );
  }
  const points = POINTS[valeur] ?? [];
  return (
    <span role="img" aria-label={`Dé : ${valeur}`} className={`${FORME} bg-white`}>
      {CASES.map((c) => (
        <span
          key={c}
          aria-hidden="true"
          data-point={points.includes(c) ? '' : undefined}
          className={points.includes(c) ? 'size-2 rounded-full bg-[var(--encre)]' : 'size-2'}
        />
      ))}
    </span>
  );
}
