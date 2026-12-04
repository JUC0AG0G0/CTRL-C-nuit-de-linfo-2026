import { SalleResumeDto } from '../salles/salle.dto';

export class MuseeResumeDto {
  slug: string;
  nom: string;
  ville: string;
  pays: string;
  /** Identifiant du continent sur la planète. */
  continent: string;
  description: string;
  ordre: number;
  /** Nombre d'œuvres que le musée peut exposer. */
  capacite: number;
  nbSalles: number;
}

export class MuseeDetailDto extends MuseeResumeDto {
  /** Salles du musée, dans l'ordre du plan. */
  salles: SalleResumeDto[];
}
