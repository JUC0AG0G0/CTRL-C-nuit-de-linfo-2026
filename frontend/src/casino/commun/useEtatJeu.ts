import { useRef, useState } from 'react';

/**
 * État d'une manche lisible tout de suite après écriture.
 * Deux clics avant le re-rendu : le second voit, via `lire()`, l'état écrit par le premier,
 * ce qui protège les jeux du double clic. Pas d'updater `setState(prev => …)` : StrictMode le rejoue.
 */
export function useEtatJeu<E>(initial: E): { etat: E; lire: () => E; ecrire: (suivant: E) => void } {
  const [etat, setEtat] = useState(initial);
  const courant = useRef(etat);
  const [actions] = useState(() => ({
    lire: () => courant.current,
    ecrire: (suivant: E) => {
      courant.current = suivant;
      setEtat(suivant);
    },
  }));
  return { etat, ...actions };
}
