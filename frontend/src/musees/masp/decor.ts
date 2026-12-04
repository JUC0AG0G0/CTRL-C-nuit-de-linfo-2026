import type { DecorMusee } from '../interieur/definition';
import { creerVolumeMasp } from '../interieur/modeles/decor';

/** Volume suspendu de la praça, masqué avec les autres toits par la caméra. */
export const decorMasp: DecorMusee = (plan, mats) => {
  const volume = plan.decors.find((decor) => decor.type === 'volume-masp');
  if (!volume) return [];
  return [{ objet: creerVolumeMasp(volume.x, volume.z, mats), zone: 'praca', toit: true }];
};
