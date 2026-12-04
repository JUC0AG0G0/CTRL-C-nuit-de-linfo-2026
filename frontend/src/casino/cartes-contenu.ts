import { OEUVRES as OEUVRES_EGYPTE } from '../musees/egypte-caire/oeuvres';
import type { Oeuvre } from '../musees/interieur/types';
import { OEUVRES_LOUVRE } from '../musees/louvre/oeuvres';
import { OEUVRES_MASP } from '../musees/masp/oeuvres';
import { OEUVRES_METROPOLITAN } from '../musees/metropolitan/oeuvres';
import { OEUVRES_PALAIS } from '../musees/musee-du-palais/oeuvres';
import { COULEURS } from './commun/cartes';
import type { CodeCarte, Couleur, Valeur } from './types';

/** Contenu d'une carte de la collection (spec §6.1). Les règles des jeux n'en dépendent jamais. */
export interface ContenuCarte {
  titre: string;
  image?: string;
  description?: string;
}

/** Illustrations nommées `<dossier>-<rang>.webp`, le rang (de 1 à 10) suivant l'ordre du `oeuvres.ts` du musée. */
const ILLUSTRATIONS = import.meta.glob<string>('../assets/cartes/illustrations/*.webp', {
  eager: true,
  import: 'default',
});

interface MuseeCartes {
  dossier: string;
  oeuvres: readonly Oeuvre[];
}

const LOUVRE: MuseeCartes = { dossier: 'louvre', oeuvres: OEUVRES_LOUVRE };
const METROPOLITAN: MuseeCartes = { dossier: 'metropolitan', oeuvres: OEUVRES_METROPOLITAN };
const PALAIS: MuseeCartes = { dossier: 'musee-du-palais', oeuvres: OEUVRES_PALAIS };
const EGYPTE: MuseeCartes = { dossier: 'egypte-caire', oeuvres: OEUVRES_EGYPTE };
const MASP: MuseeCartes = { dossier: 'masp', oeuvres: OEUVRES_MASP };

/** Une couleur par musée, sur l'as et les cartes de 2 à 10 : dix cartes pour ses dix œuvres. */
const MUSEE_DE_LA_COULEUR: Record<Couleur, MuseeCartes> = {
  pique: LOUVRE,
  coeur: METROPOLITAN,
  carreau: PALAIS,
  trefle: EGYPTE,
};
const NUMEROTEES: readonly Valeur[] = ['as', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const FIGURES: readonly Valeur[] = ['valet', 'dame', 'roi'];

function contenuOeuvre({ dossier, oeuvres }: MuseeCartes, rang: number): ContenuCarte {
  const { titre, resume } = oeuvres[rang];
  // Le résumé, plus court que la description, reste lisible dans l'encadré du bas
  return { titre, description: resume, image: ILLUSTRATIONS[`../assets/cartes/illustrations/${dossier}-${rang + 1}.webp`] };
}

function associerOeuvres(): Partial<Record<CodeCarte, ContenuCarte>> {
  const numerotees = COULEURS.flatMap((couleur) =>
    NUMEROTEES.map((valeur, rang) => [`${valeur}-${couleur}`, contenuOeuvre(MUSEE_DE_LA_COULEUR[couleur], rang)]),
  );
  // Les 10 œuvres du MASP vont aux 12 figures dans l'ordre du paquet : la dame et le roi de trèfle restent sans œuvre
  const figures = COULEURS.flatMap((couleur) => FIGURES.map((valeur) => `${valeur}-${couleur}`))
    .slice(0, MASP.oeuvres.length)
    .map((code, rang) => [code, contenuOeuvre(MASP, rang)]);
  return Object.fromEntries([...numerotees, ...figures]);
}

/** Correspondance code → contenu. Une carte absente s'affiche avec sa valeur et sa couleur. */
export const CONTENU_CARTES: Partial<Record<CodeCarte, ContenuCarte>> = associerOeuvres();
