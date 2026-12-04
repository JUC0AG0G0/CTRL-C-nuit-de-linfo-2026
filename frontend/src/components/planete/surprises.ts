import { continentEn } from './continents';

export const SURPRISES = {
  kraken: {
    position: [-142, -13],
    nom: 'Le kraken du Pacifique',
    message:
      'Coucou ! Avec mes huit bras, je fais le ménage dans le plus grand océan du monde. Moins de plastique, plus de poissons : mes voisins reviennent enfin jouer avec moi !',
    emoji: '🐙',
  },
  baleine: {
    position: [-35, 7],
    nom: 'La baleine de l’Atlantique',
    message:
      'Psst… Mon chant porte à des centaines de kilomètres sous l’eau. Depuis qu’on protège les océans, toute ma famille revient chanter dans l’Atlantique !',
    emoji: '🐋',
  },
  astronaute: {
    nom: 'Un message de la Lune',
    message:
      'Salut, explorateur ! D’ici, la Terre tient dans ma main : une bille bleue, sans aucune frontière. Prends-en soin, c’est la seule que nous avons.',
    emoji: '🧑‍🚀',
  },
  soleil: {
    nom: 'Le Soleil te fait un clin d’œil',
    message:
      'Hé, c’est moi qui éclaire ton voyage ! En une heure, j’envoie à la Terre plus d’énergie que l’Humanité n’en utilise en un an. Des panneaux solaires, et c’est cadeau !',
    emoji: '☀️',
  },
} as const;

export type Surprise = keyof typeof SURPRISES;
export type SurpriseMarine = 'kraken' | 'baleine';

export const OCEANS: readonly SurpriseMarine[] = ['kraken', 'baleine'];

/** La surprise est-elle cachée dans un océan (et donc montrée sur la planète) ? */
export function estMarine(id: Surprise): id is SurpriseMarine {
  return (OCEANS as readonly Surprise[]).includes(id);
}

export function surpriseEnMer(lon: number, lat: number): SurpriseMarine | undefined {
  if (continentEn(lon, lat)) return undefined;
  return OCEANS.find((id) => {
    const [centreLon, centreLat] = SURPRISES[id].position;
    return Math.hypot(lon - centreLon, lat - centreLat) <= 23;
  });
}
