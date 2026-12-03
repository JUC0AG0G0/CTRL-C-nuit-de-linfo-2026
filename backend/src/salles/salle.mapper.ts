import { SalleResumeDto } from './salle.dto';
import { Salle } from './salle.entity';

export function versSalleResume(
  salle: Salle,
  nbOeuvres: number,
): SalleResumeDto {
  return {
    slug: salle.slug,
    nom: salle.nom,
    theme: salle.theme,
    description: salle.description,
    ordre: salle.ordre,
    imageUrl: salle.imageUrl,
    imageAlt: salle.imageAlt,
    nbOeuvres,
  };
}
