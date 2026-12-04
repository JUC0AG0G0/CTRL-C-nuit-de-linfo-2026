import type { InterieurMusee } from '../interieur/definition';
import { decorLouvre } from './decor';
import { OEUVRES_LOUVRE } from './oeuvres';
import { PLAN_LOUVRE } from './plan';
import { SCULPTURES_LOUVRE } from './sculptures';

export const MUSEE_LOUVRE: InterieurMusee = {
  id: 'louvre',
  nom: 'Le Louvre',
  plan: PLAN_LOUVRE,
  oeuvres: OEUVRES_LOUVRE,
  sculptures: SCULPTURES_LOUVRE,
  decor: decorLouvre,
};
