import type { InterieurMusee } from '../interieur/definition';
import { decorMasp } from './decor';
import { OEUVRES_MASP } from './oeuvres';
import { PLAN_MASP } from './plan';
import { SCULPTURES_MASP } from './sculptures';

export const MUSEE_MASP: InterieurMusee = {
  id: 'masp',
  nom: 'MASP · Museu de Arte de São Paulo',
  plan: PLAN_MASP,
  oeuvres: OEUVRES_MASP,
  sculptures: SCULPTURES_MASP,
  decor: decorMasp,
};
