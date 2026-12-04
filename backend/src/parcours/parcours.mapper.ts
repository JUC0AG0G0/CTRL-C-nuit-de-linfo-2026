import { versOeuvreResume } from '../oeuvres/oeuvre.mapper';
import { EtapeDto, ParcoursDetailDto, ParcoursResumeDto } from './parcours.dto';
import { EtapeParcours } from './etape-parcours.entity';
import { Parcours } from './parcours.entity';

export function versParcoursResume(
  parcours: Parcours,
  nbEtapes: number,
): ParcoursResumeDto {
  return {
    slug: parcours.slug,
    titre: parcours.titre,
    description: parcours.description,
    dureeMinutes: parcours.dureeMinutes,
    nbEtapes,
    source: parcours.source,
  };
}

export function versEtape(
  etape: Pick<EtapeParcours, 'ordre' | 'commentaire' | 'oeuvre'>,
): EtapeDto {
  return {
    ordre: etape.ordre,
    commentaire: etape.commentaire,
    oeuvre: versOeuvreResume(etape.oeuvre),
  };
}

export function versParcoursDetail(parcours: Parcours): ParcoursDetailDto {
  return {
    ...versParcoursResume(parcours, parcours.etapes.length),
    etapes: parcours.etapes.map(versEtape),
  };
}
