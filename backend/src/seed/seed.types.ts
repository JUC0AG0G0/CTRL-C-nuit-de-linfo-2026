/**
 * Format des fichiers de contenu du musée (src/seed/data/*.json).
 *
 * - Les liens entre fichiers se font par slug (ex. `"salle": "soigner"`).
 * - Le contenu est chargé à chaque démarrage du back : upsert par slug,
 *   donc modifier un JSON puis pousser met à jour la prod sans doublon.
 * - Rien n'est supprimé : retirer une entrée du JSON ne l'efface pas en base.
 * - Un slug inconnu est ignoré avec un avertissement dans les logs.
 */

/** Musée de la planète (onglets « Musées » et « Feuille 4 » du tableur de contenu). */
export interface SeedMusee {
  /** Même identifiant que le musée de la planète côté front. */
  slug: string;
  nom: string;
  ville?: string;
  pays?: string;
  /** Identifiant du continent sur la planète (ex. `europe`). */
  continent?: string;
  description?: string;
  ordre?: number;
  /** Nombre d'œuvres que le musée peut exposer. */
  capacite?: number;
}

export interface SeedSalle {
  slug: string;
  nom: string;
  theme: string;
  description?: string;
  /** Ordre d'affichage dans le plan du musée. */
  ordre?: number;
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Slug du musée qui abrite la salle. */
  musee?: string | null;
}

export interface SeedOeuvre {
  slug: string;
  titre: string;
  /** Entre 2006 et 2046. Peut manquer (anomalie volontaire possible). */
  annee?: number | null;
  /** Texte court pour les cartes et les listes. */
  resume?: string;
  description?: string;
  domaine?: string | null;
  /** Pays, organisation ou personnes à l'origine de la réussite. */
  origine?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Débloquée par le jackpot du jeu. */
  rare?: boolean;
  /** Slug de la salle. */
  salle?: string | null;
}

export interface SeedExposition {
  slug: string;
  titre: string;
  description?: string;
  /** Format AAAA-MM-JJ. */
  dateDebut: string;
  /** Format AAAA-MM-JJ. */
  dateFin: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Slugs des œuvres exposées. */
  oeuvres: string[];
}

export interface SeedEtape {
  /** Slug de l'œuvre. L'ordre des étapes est celui du tableau. */
  oeuvre: string;
  commentaire?: string;
}

export interface SeedParcours {
  slug: string;
  titre: string;
  description?: string;
  dureeMinutes: number;
  etapes: SeedEtape[];
}
