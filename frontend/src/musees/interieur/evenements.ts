/** Petits événements aléatoires qui animent le musée, avec un hasard injectable pour des tests reproductibles. */

export type TypeEvenement = 'chat' | 'deambulateur' | 'agent';

export const TYPES_EVENEMENTS: readonly TypeEvenement[] = ['chat', 'deambulateur', 'agent'];

/** Générateur pseudo-aléatoire (mulberry32) : même graine, même suite de nombres entre 0 et 1. */
export function creerHasard(graine: number): () => number {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface OptionsPlanificateur {
  /** Délai entre deux événements, en secondes. */
  min?: number;
  max?: number;
  /** Durée maximale d'un événement, au cas où l'acteur ne le termine pas. */
  dureeMax?: number;
}

export interface Planificateur {
  /** Avance le temps. Renvoie l'événement qui commence, s'il y en a un. */
  avancer(dt: number, enPause: boolean): TypeEvenement | null;
  /** Termine l'événement en cours (l'acteur a fini son trajet). */
  terminer(): void;
  readonly actif: TypeEvenement | null;
}

/** Un événement à la fois, toutes les `min` à `max` secondes, jamais deux fois le même d'affilée. */
export function creerPlanificateur(hasard: () => number, options: OptionsPlanificateur = {}): Planificateur {
  const { min = 20, max = 40, dureeMax = 35 } = options;
  const delai = () => min + hasard() * (max - min);
  let attente = delai() / 2; // le premier arrive un peu plus vite
  let actif: TypeEvenement | null = null;
  let duree = 0;
  let dernier: TypeEvenement | null = null;

  const terminer = () => {
    if (!actif) return;
    actif = null;
    attente = delai();
  };

  return {
    get actif() {
      return actif;
    },
    terminer,
    avancer(dt, enPause) {
      if (enPause) return null;
      if (actif) {
        duree += dt;
        if (duree >= dureeMax) terminer();
        return null;
      }
      attente -= dt;
      if (attente > 0) return null;
      const possibles = TYPES_EVENEMENTS.filter((t) => t !== dernier);
      actif = possibles[Math.min(possibles.length - 1, Math.floor(hasard() * possibles.length))];
      dernier = actif;
      duree = 0;
      return actif;
    },
  };
}
