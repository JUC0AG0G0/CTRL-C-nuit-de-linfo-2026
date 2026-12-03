import type { ContinentId } from '../components/planete/continents';
import { museeDuContinent as museePlaneteDuContinent } from '../components/planete/musees';
import type { SlugMusee } from './types';

export interface Musee {
  slug: SlugMusee;
  nom: string;
  jeu: string;
  ordre: number;
  disponible: boolean;
  continent: ContinentId;
  exposition: string;
}

// Le nom vient du musée réel posé sur la planète : une seule source, partagée avec l'équipe 3D
function nomDuMusee(continent: ContinentId): string {
  const musee = museePlaneteDuContinent(continent);
  if (!musee) throw new Error(`Aucun musée de la planète sur le continent « ${continent} »`);
  return musee.nom;
}

function creerMusee(musee: Omit<Musee, 'nom'>): Musee {
  return { ...musee, nom: nomDuMusee(musee.continent) };
}

/** Les 5 musées du casino, un par continent (spec §7). Un musée devient `disponible` quand son jeu est jouable. */
export const MUSEES: readonly Musee[] = [
  creerMusee({
    slug: 'bonneteau',
    jeu: 'Le Bonneteau',
    ordre: 1,
    disponible: false,
    continent: 'europe',
    exposition: 'Une carte se cache sous trois gobelets : faut-il garder son choix ou changer d’avis ?',
  }),
  creerMusee({
    slug: 'fusee',
    jeu: 'La Fusée',
    ordre: 2,
    disponible: false,
    continent: 'amerique-nord',
    exposition: 'Une fusée décolle, et chaque seconde de vol multiplie la mise… jusqu’à l’explosion.',
  }),
  creerMusee({
    slug: 'blackjack',
    jeu: 'Le XXIe Siècle',
    ordre: 3,
    disponible: false,
    continent: 'asie',
    exposition: 'Approche-toi de 21 sans le dépasser, et découvre les probabilités cachées dans le paquet.',
  }),
  creerMusee({
    slug: 'bluff',
    jeu: 'Le Bluff',
    ordre: 4,
    disponible: false,
    continent: 'afrique',
    exposition: 'Une carte chacun, un adversaire, et l’art de faire croire que tu as la meilleure.',
  }),
  creerMusee({
    slug: 'des-menteurs',
    jeu: 'Les Dés menteurs',
    ordre: 5,
    disponible: false,
    continent: 'amerique-sud',
    exposition: 'Des dés cachés sous des gobelets : annonce, bluffe, et calcule tes chances.',
  }),
];

export function museeParSlug(slug: string): Musee | undefined {
  return MUSEES.find((m) => m.slug === slug);
}

export function museeDuContinent(id: ContinentId): Musee | undefined {
  return MUSEES.find((m) => m.continent === id);
}
