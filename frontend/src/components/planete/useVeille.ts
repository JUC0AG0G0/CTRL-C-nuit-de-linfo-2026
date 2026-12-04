import { useEffect, useRef } from 'react';

/** Temps sans rien toucher avant que la planète se remette à tourner, puis avant que le message revienne. */
export const DELAI_VEILLE_MS = 30_000;

const GESTES = ['pointerdown', 'keydown', 'wheel'] as const;

type Rappels = Readonly<{ reprendreRotation: () => void; montrerMessage: () => void }>;

/**
 * Veille de la planète : tant que `active` est vrai (aucune fiche ni surprise ouverte), 30 s sans geste
 * relancent la rotation, puis 30 s de plus font revenir le message d'accueil. Chaque geste remet le compte à zéro.
 */
export function useVeille(active: boolean, rappels: Rappels) {
  const actuels = useRef(rappels);
  actuels.current = rappels;

  useEffect(() => {
    if (!active) return;
    let minuteurs: ReturnType<typeof setTimeout>[] = [];
    const arreter = () => minuteurs.forEach(clearTimeout);
    const relancer = () => {
      arreter();
      minuteurs = [
        setTimeout(() => actuels.current.reprendreRotation(), DELAI_VEILLE_MS),
        setTimeout(() => actuels.current.montrerMessage(), 2 * DELAI_VEILLE_MS),
      ];
    };
    relancer();
    GESTES.forEach((geste) => window.addEventListener(geste, relancer, { passive: true }));
    return () => {
      arreter();
      GESTES.forEach((geste) => window.removeEventListener(geste, relancer));
    };
  }, [active]);
}
