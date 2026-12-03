import { OeuvreResumeDto } from '../oeuvres/oeuvre.dto';

export class ParcoursResumeDto {
  slug: string;
  titre: string;
  description: string;
  dureeMinutes: number;
  nbEtapes: number;
}

export class EtapeDto {
  /** Position dans le parcours, à partir de 1. */
  ordre: number;
  /** Texte lu par le guide à cette étape. */
  commentaire: string;
  oeuvre: OeuvreResumeDto;
}

export class ParcoursDetailDto extends ParcoursResumeDto {
  /** Étapes dans l'ordre de la visite. */
  etapes: EtapeDto[];
}
