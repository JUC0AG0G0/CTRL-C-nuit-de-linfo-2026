import { OeuvreResumeDto } from '../oeuvres/oeuvre.dto';

export class ExpositionResumeDto {
  slug: string;
  titre: string;
  description: string;
  /** Format AAAA-MM-JJ. */
  dateDebut: string;
  /** Format AAAA-MM-JJ. */
  dateFin: string;
  imageUrl: string | null;
  /** Texte alternatif de l'image (accessibilité). */
  imageAlt: string | null;
  /** Vrai si l'exposition est ouverte aujourd'hui. */
  enCours: boolean;
}

export class ExpositionDetailDto extends ExpositionResumeDto {
  oeuvres: OeuvreResumeDto[];
}
