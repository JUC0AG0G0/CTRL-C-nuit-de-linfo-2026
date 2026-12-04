import { MuseeRefDto, OeuvreResumeDto } from '../oeuvres/oeuvre.dto';

export class SalleResumeDto {
  slug: string;
  nom: string;
  theme: string;
  description: string;
  /** Ordre d'affichage dans le plan du musée. */
  ordre: number;
  imageUrl: string | null;
  /** Texte alternatif de l'image (accessibilité). */
  imageAlt: string | null;
  nbOeuvres: number;
  /** Musée qui abrite la salle (peut manquer). */
  musee: MuseeRefDto | null;
}

export class SalleDetailDto extends SalleResumeDto {
  /** Œuvres de la salle, triées par année. */
  oeuvres: OeuvreResumeDto[];
}
