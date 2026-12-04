/** Référence courte vers la salle d'une œuvre. */
export class SalleRefDto {
  slug: string;
  nom: string;
}

/** Référence courte vers un musée. */
export class MuseeRefDto {
  slug: string;
  nom: string;
}

export class OeuvreResumeDto {
  slug: string;
  titre: string;
  /** Année de la réussite (peut manquer). */
  annee: number | null;
  /** Texte court pour les cartes et les listes. */
  resume: string;
  domaine: string | null;
  imageUrl: string | null;
  /** Texte alternatif de l'image (accessibilité). */
  imageAlt: string | null;
  /** Salle où l'œuvre est exposée (peut manquer). */
  salle: SalleRefDto | null;
  /** Musée de la salle (peut manquer). */
  musee: MuseeRefDto | null;
}

export class OeuvreDetailDto extends OeuvreResumeDto {
  description: string;
  /** Pays, organisation ou personnes à l'origine de la réussite. */
  origine: string | null;
}
