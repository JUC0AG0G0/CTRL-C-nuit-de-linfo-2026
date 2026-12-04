import { OeuvreResumeDto } from '../oeuvres/oeuvre.dto';

export class ParcoursResumeDto {
  slug: string;
  titre: string;
  description: string;
  dureeMinutes: number;
  nbEtapes: number;
  /** 'musee' : visite du musée ; 'mcp' : visite créée par un assistant IA. */
  source: string;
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

/** Visite proposée sur mesure (non enregistrée). */
export class ParcoursProposeDto {
  titre: string;
  /** Durée demandée, en minutes. */
  dureeMinutes: number;
  /** Thèmes demandés (vide : tout le musée). */
  themes: string[];
  /** Étapes dans l'ordre de passage. */
  etapes: EtapeDto[];
}

/** Visite créée par un assistant IA, avec son adresse publique sur le site. */
export class ParcoursCreeDto extends ParcoursDetailDto {
  url: string;
}
