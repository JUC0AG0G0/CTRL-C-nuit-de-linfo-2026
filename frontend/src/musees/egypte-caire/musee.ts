import type { InterieurMusee } from '../interieur/definition';
import { OEUVRES } from './oeuvres';
import { PLAN_CAIRE } from './plan';
import { SCULPTURES_CAIRE } from './sculptures';

export const MUSEE_CAIRE: InterieurMusee = {
  id: 'musee-egyptien',
  nom: 'Musée égyptien du Caire',
  plan: PLAN_CAIRE,
  oeuvres: OEUVRES,
  sculptures: SCULPTURES_CAIRE,
};
