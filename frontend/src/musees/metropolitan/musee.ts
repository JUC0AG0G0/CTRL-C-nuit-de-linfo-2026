import type { InterieurMusee } from '../interieur/definition';
import { decorMetropolitan } from './decor';
import { OEUVRES_METROPOLITAN } from './oeuvres';
import { PLAN_METROPOLITAN } from './plan';
import { SCULPTURES_METROPOLITAN } from './sculptures';

export const MUSEE_METROPOLITAN: InterieurMusee = {
  id: 'metropolitan',
  nom: 'Le Met',
  plan: PLAN_METROPOLITAN,
  oeuvres: OEUVRES_METROPOLITAN,
  sculptures: SCULPTURES_METROPOLITAN,
  decor: decorMetropolitan,
};
