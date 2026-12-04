import type { InterieurMusee } from '../interieur/definition';
import { decorPalais } from './decor';
import { OEUVRES_PALAIS } from './oeuvres';
import { PLAN_PALAIS } from './plan';
import { SCULPTURES_PALAIS } from './sculptures';

export const MUSEE_PALAIS: InterieurMusee = {
  id: 'musee-du-palais',
  nom: 'Le Musée du Palais',
  plan: PLAN_PALAIS,
  oeuvres: OEUVRES_PALAIS,
  sculptures: SCULPTURES_PALAIS,
  decor: decorPalais,
};
