import type { CSSProperties } from 'react';
import './TransitionNuages.css';

/** Durée de la transition (ms) quand les animations sont autorisées. */
export const DUREE_NUAGES_MS = 900;
/** Durée raccourcie quand l'utilisateur demande moins d'animations. */
export const DUREE_NUAGES_REDUITE_MS = 150;

/** Durée de l'accumulation des nuages avant d'entrer dans un musée (ms). */
export const DUREE_ACCUMULATION_MS = 1600;
/** Avant l'accumulation, on laisse voir le plongeon de la planète vers le musée (ms). */
export const ATTENTE_PLONGEON_MS = 1000;

/** Vrai si l'utilisateur a demandé à réduire les animations. */
export function mouvementReduit(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Durée effective de la transition, selon la préférence de l'utilisateur. */
export function dureeNuages(): number {
  return mouvementReduit() ? DUREE_NUAGES_REDUITE_MS : DUREE_NUAGES_MS;
}

/** Durée effective de l'accumulation des nuages. */
export function dureeAccumulation(): number {
  return mouvementReduit() ? DUREE_NUAGES_REDUITE_MS : DUREE_ACCUMULATION_MS;
}

/** Attente effective avant l'accumulation (aucune si les animations sont réduites). */
export function attentePlongeon(): number {
  return mouvementReduit() ? 0 : ATTENTE_PLONGEON_MS;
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

export type PhaseNuages = 'entree' | 'sortie' | 'accumulation' | 'couvert';

interface Props {
  /**
   * « entree » : les nuages arrivent des côtés et couvrent l'écran ; « sortie » : ils s'écartent ;
   * « accumulation » : ils apparaissent un à un jusqu'à tout couvrir ; « couvert » : l'écran reste couvert.
   */
  phase: PhaseNuages;
  /** Délai avant que les premiers nuages apparaissent (ms), en accumulation. */
  attente?: number;
}

/** Rideau de nuages décoratif, plein écran, pour passer d'une page à l'autre. */
export default function TransitionNuages({ phase, attente = 0 }: Readonly<Props>) {
  const duree = phase === 'accumulation' ? dureeAccumulation() : dureeNuages();
  const style = { '--duree': `${duree}ms`, '--attente': `${attente}ms` } as CSSProperties;
  // En accumulation, les bouffées apparaissent l'une après l'autre, en alternant les côtés.
  const pas = (duree * 0.55) / (BOUFFEES.length * 2);
  return (
    <div aria-hidden="true" data-testid="nuages" className={`nuages nuages--${phase}`} style={style}>
      <div className="nuages__voile" />
      {(['gauche', 'droite'] as const).map((cote, c) => (
        <div key={cote} className={`nuages__groupe nuages__groupe--${cote}`}>
          {BOUFFEES.map(([decalage, haut, taille], i) => (
            <span
              key={`${decalage}-${haut}`}
              className="nuage"
              style={{
                [cote === 'gauche' ? 'left' : 'right']: `${decalage}%`,
                top: `${haut}%`,
                width: `${taille}vmax`,
                height: `${taille}vmax`,
                ['--retard' as string]: `${attente + Math.round((i * 2 + c) * pas)}ms`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
