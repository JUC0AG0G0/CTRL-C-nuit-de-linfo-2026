import type { InterieurMusee } from '../interieur/definition';
import { OEUVRES_METROPOLITAN } from './oeuvres';
import { PLAN_METROPOLITAN } from './plan';

export const MUSEE_METROPOLITAN: InterieurMusee = {
  id: 'metropolitan',
  nom: 'Le Met',
  plan: PLAN_METROPOLITAN,
  oeuvres: OEUVRES_METROPOLITAN,
  sculptures: {},
};
