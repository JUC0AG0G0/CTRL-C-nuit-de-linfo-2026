import { Musee } from '../musees/musee.entity';
import { Salle } from '../salles/salle.entity';
import { OeuvreDetailDto, OeuvreResumeDto } from './oeuvre.dto';
import { Oeuvre } from './oeuvre.entity';

/**
 * @param salle salle déjà connue (évite une jointure), sinon la relation chargée.
 */
export function versOeuvreResume(
  oeuvre: Oeuvre,
  salle: Salle | null | undefined = oeuvre.salle,
): OeuvreResumeDto {
  return {
    slug: oeuvre.slug,
    titre: oeuvre.titre,
    annee: oeuvre.annee,
    resume: oeuvre.resume,
    domaine: oeuvre.domaine,
    imageUrl: oeuvre.imageUrl,
    imageAlt: oeuvre.imageAlt,
    salle: versRef(salle),
    musee: versRef(salle?.musee),
  };
}

/** Référence courte (slug et nom) vers une salle ou un musée. */
export function versRef(
  cible: Salle | Musee | null | undefined,
): { slug: string; nom: string } | null {
  return cible ? { slug: cible.slug, nom: cible.nom } : null;
}

export function versOeuvreDetail(oeuvre: Oeuvre): OeuvreDetailDto {
  return {
    ...versOeuvreResume(oeuvre),
    description: oeuvre.description,
    origine: oeuvre.origine,
  };
}
