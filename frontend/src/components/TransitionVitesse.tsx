import type { CSSProperties } from 'react';
import { mouvementReduit } from './mouvementReduit';
import './TransitionVitesse.css';

export const DUREE_DEPART_MS = 1750;
export const DUREE_ARRIVEE_MS = 420;
export const DUREE_REDUITE_MS = 150;
const AMORCE_VITESSE_MS = 480;

type Phase = 'depart' | 'arrivee';

export function dureeTransition(phase: Phase): number {
  if (mouvementReduit()) return DUREE_REDUITE_MS;
  return phase === 'depart' ? DUREE_DEPART_MS : DUREE_ARRIVEE_MS;
}

// L'angle d'or répartit les étoiles sans aligner les traînées.
const ETOILES = Array.from({ length: 56 }, (_, index) => ({
  id: index,
  angle: (index * 137.508) % 360,
  distance: 3 + (index * 11) % 29,
  longueur: 10 + (index * 19) % 25,
  decalage: (index * 41) % 240,
}));

export default function TransitionVitesse({ phase }: Readonly<{ phase: Phase }>) {
  const style = {
    '--duree': `${dureeTransition(phase)}ms`,
    '--amorce-vitesse': `${AMORCE_VITESSE_MS}ms`,
  } as CSSProperties;

  return (
    <div aria-hidden="true" data-testid="transition-vitesse" className={`vitesse vitesse--${phase}`} style={style}>
      <div className="vitesse__ciel" />
      {phase === 'depart' && ETOILES.map(({ id, angle, distance, longueur, decalage }) => (
        <span
          key={id}
          className="vitesse__rayon"
          style={{
            transform: `rotate(${angle}deg)`,
            '--distance': `${distance}vmax`,
            '--longueur': `${longueur}vmax`,
            '--decalage': `${decalage}ms`,
          } as CSSProperties}
        />
      ))}
      <div className="vitesse__voile" />
    </div>
  );
}
