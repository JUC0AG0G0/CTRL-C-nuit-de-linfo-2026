import { type RefObject, useEffect, useRef } from 'react';

/**
 * À chaque changement de phase, donne le focus au premier bouton actif de la zone renvoyée :
 * on enchaîne toute une partie au clavier sans chercher le bouton suivant.
 * Rien au premier rendu, pour ne pas voler le focus à l'arrivée sur la page.
 */
export function useFocusSurPhase(phase: string): RefObject<HTMLDivElement | null> {
  const zone = useRef<HTMLDivElement>(null);
  const phasePrecedente = useRef(phase);
  useEffect(() => {
    if (phasePrecedente.current === phase) return;
    phasePrecedente.current = phase;
    zone.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }, [phase]);
  return zone;
}
