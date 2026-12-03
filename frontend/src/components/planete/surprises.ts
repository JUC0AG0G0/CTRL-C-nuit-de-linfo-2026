import { continentEn } from './continents';

export const SURPRISES = {
  kraken: {
    position: [-142, -13],
    nom: 'Le kraken du Pacifique',
    message: 'Huit bras pour te dire bonjour !',
    emoji: '🐙',
  },
  baleine: {
    position: [-35, 7],
    nom: 'La baleine de l’Atlantique',
    message: 'Je t’ai entendu remuer l’océan !',
    emoji: '🐋',
  },
  astronaute: {
    nom: 'Un message de la Lune',
    message: 'Salut, explorateur ! D’ici, la Terre ressemble à une bille bleue. Prends-en soin !',
    emoji: '🧑‍🚀',
  },
} as const;

export type Surprise = keyof typeof SURPRISES;
export type SurpriseMarine = Exclude<Surprise, 'astronaute'>;

export const OCEANS: readonly SurpriseMarine[] = ['kraken', 'baleine'];

export function surpriseEnMer(lon: number, lat: number): SurpriseMarine | undefined {
  if (continentEn(lon, lat)) return undefined;
  return OCEANS.find((id) => {
    const [centreLon, centreLat] = SURPRISES[id].position;
    return Math.hypot(lon - centreLon, lat - centreLat) <= 23;
  });
}
