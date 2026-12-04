import { continentEn } from './continents';

export const SURPRISES = {
  kraken: {
    position: [-142, -13],
    // [lonMin, lonMax, latMin, latMax] : tout le Pacifique, côtes américaines comprises.
    zones: [[120, 180, -65, 65], [-180, -105, -65, 65], [-105, -84, -65, 12], [-105, -92, 12, 20], [-84, -78, -65, 8]],
    nom: 'Le kraken du Pacifique',
    message:
      'Coucou ! Avec mes huit bras, je fais le ménage dans le plus grand océan du monde. Moins de plastique, plus de poissons : mes voisins reviennent enfin jouer avec moi !',
    emoji: '🐙',
  },
  baleine: {
    position: [-35, 7],
    // Tout l’Atlantique, Caraïbes et golfe du Mexique compris.
    zones: [[-78, 20, -65, 70], [-100, -78, 8, 70]],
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

/** Océan à surprise sous ce point (le Pacifique l’emporte sur l’Atlantique le long des Amériques). */
export function surpriseEnMer(lon: number, lat: number): SurpriseMarine | undefined {
  if (continentEn(lon, lat)) return undefined;
  return OCEANS.find((id) => SURPRISES[id].zones.some(([lonMin, lonMax, latMin, latMax]) =>
    lon >= lonMin && lon <= lonMax && lat >= latMin && lat <= latMax));
}
