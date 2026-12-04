import { MuseeResumeDto } from './musee.dto';
import { Musee } from './musee.entity';

export function versMuseeResume(musee: Musee, nbSalles: number): MuseeResumeDto {
  return {
    slug: musee.slug,
    nom: musee.nom,
    ville: musee.ville,
    pays: musee.pays,
    continent: musee.continent,
    description: musee.description,
    ordre: musee.ordre,
    capacite: musee.capacite,
    nbSalles,
  };
}
