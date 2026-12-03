import type { CSSProperties } from 'react';
import './TransitionNuages.css';

/** Durée de la transition (ms) quand les animations sont autorisées. */
export const DUREE_NUAGES_MS = 900;
/** Durée raccourcie quand l'utilisateur demande moins d'animations. */
export const DUREE_NUAGES_REDUITE_MS = 150;

/** Vrai si l'utilisateur a demandé à réduire les animations. */
export function mouvementReduit(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Durée effective de la transition, selon la préférence de l'utilisateur. */
export function dureeNuages(): number {
  return mouvementReduit() ? DUREE_NUAGES_REDUITE_MS : DUREE_NUAGES_MS;
}

// Bouffées de nuage d'un côté de l'écran : [décalage horizontal %, haut %, taille vmax].
// L'autre côté reprend les mêmes, en miroir.
const BOUFFEES: ReadonlyArray<readonly [number, number, number]> = [
  [-12, -12, 46],
  [14, 6, 40],
  [-6, 32, 52],
  [20, 44, 42],
  [-10, 68, 48],
  [16, 80, 40],
  [34, -6, 36],
  [38, 28, 38],
  [40, 60, 36],
  [30, 88, 34],
];

interface Props {
  /** « entree » : les nuages couvrent l'écran ; « sortie » : ils s'écartent. */
  phase: 'entree' | 'sortie';
}

/** Rideau de nuages décoratif, plein écran, pour passer d'une page à l'autre. */
export default function TransitionNuages({ phase }: Readonly<Props>) {
  const style = { '--duree': `${dureeNuages()}ms` } as CSSProperties;
  return (
    <div aria-hidden="true" data-testid="nuages" className={`nuages nuages--${phase}`} style={style}>
      <div className="nuages__voile" />
      {(['gauche', 'droite'] as const).map((cote) => (
        <div key={cote} className={`nuages__groupe nuages__groupe--${cote}`}>
          {BOUFFEES.map(([decalage, haut, taille]) => (
            <span
              key={`${decalage}-${haut}`}
              className="nuage"
              style={{
                [cote === 'gauche' ? 'left' : 'right']: `${decalage}%`,
                top: `${haut}%`,
                width: `${taille}vmax`,
                height: `${taille}vmax`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
