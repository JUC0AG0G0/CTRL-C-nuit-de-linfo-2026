import { ExpositionResumeDto } from './exposition.dto';
import { Exposition } from './exposition.entity';

export function estEnCours(
  exposition: Pick<Exposition, 'dateDebut' | 'dateFin'>,
  jour: string,
): boolean {
  return exposition.dateDebut <= jour && jour <= exposition.dateFin;
}

export function versExpositionResume(
  exposition: Exposition,
  jour: string,
): ExpositionResumeDto {
  return {
    slug: exposition.slug,
    titre: exposition.titre,
    description: exposition.description,
    dateDebut: exposition.dateDebut,
    dateFin: exposition.dateFin,
    imageUrl: exposition.imageUrl,
    imageAlt: exposition.imageAlt,
    enCours: estEnCours(exposition, jour),
  };
}
