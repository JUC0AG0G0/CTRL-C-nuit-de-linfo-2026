import { useEffect, useRef, useState } from 'react';
import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { useCasino } from '../../sauvegarde/CasinoContext';
import * as regles from './fusee.regles';
import type { DecisionsFusee, EtatFusee } from './fusee.regles';

const MS_PAR_SECONDE = 1000;

/** Un point de la courbe du vol. */
export interface PointVol {
  secondes: number;
  multiplicateur: number;
}

export interface ControleFusee {
  /** `null` : phase « mise », aucun vol en cours. */
  etat: EtatFusee | null;
  /** Points du vol en cours ou terminé, depuis le décollage (×1.00 à 0 s). */
  points: readonly PointVol[];
  /** Vols terminés pendant la visite (l'historique, plafonné, ne peut pas les compter). */
  volsTermines: number;
  decoller(mise: number): void;
  encaisser(): void;
  /** Retour à la phase « mise ». */
  nouveauVol(): void;
}

/**
 * Contrôleur de la Fusée : état du vol, hasard, débits, crédits et boucle d'animation.
 * `maintenant` (en ms) est injectable pour piloter le temps dans les tests.
 */
export function useFusee(maintenant: () => number): ControleFusee {
  const { debiter, crediter } = useCasino();
  const { etat, lire, ecrire } = useEtatJeu<EtatFusee | null>(null);
  const [points, setPoints] = useState<PointVol[]>([]);
  const [volsTermines, setVolsTermines] = useState(0);
  const depart = useRef(0);
  const animation = useRef<number | null>(null);

  function arreterAnimation() {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  }

  // Quitter la page en plein vol : plus aucune image, donc ni crédit ni setState après le démontage
  useEffect(() => arreterAnimation, []);

  // Seul endroit qui crédite : appelé une fois, quand le vol se termine
  function appliquer(suivant: EtatFusee) {
    ecrire(suivant);
    if (suivant.statut === 'en-vol') return;
    arreterAnimation();
    setVolsTermines((n) => n + 1);
    const decisions: DecisionsFusee = { explosion: suivant.explosion, multiplicateurEncaisse: suivant.multiplicateurEncaisse };
    crediter(suivant.gain, 'fusee', { mise: suivant.mise, gain: suivant.gain, decisions });
  }

  function secondesDeVol() {
    return (maintenant() - depart.current) / MS_PAR_SECONDE;
  }

  function image() {
    const courant = lire();
    if (courant?.statut !== 'en-vol') return;
    const secondes = secondesDeVol();
    const multiplicateur = regles.multiplicateur(secondes);
    if (multiplicateur >= courant.explosion) {
      appliquer(regles.exploser(courant));
      return;
    }
    setPoints((precedents) => [...precedents, { secondes, multiplicateur }]);
    animation.current = requestAnimationFrame(image);
  }

  return {
    etat,
    points,
    volsTermines,
    decoller(mise) {
      if (lire() !== null || !debiter(mise)) return;
      depart.current = maintenant();
      setPoints([{ secondes: 0, multiplicateur: 1 }]);
      const enVol = regles.decoller(mise, hasardCrypto);
      appliquer(enVol);
      if (enVol.statut === 'en-vol') animation.current = requestAnimationFrame(image);
    },
    encaisser() {
      const courant = lire();
      // Le multiplicateur est celui de l'instant du clic, pas celui de la dernière image affichée
      if (courant?.statut === 'en-vol') appliquer(regles.encaisser(courant, regles.multiplicateur(secondesDeVol())));
    },
    nouveauVol() {
      ecrire(null);
      setPoints([]);
    },
  };
}
