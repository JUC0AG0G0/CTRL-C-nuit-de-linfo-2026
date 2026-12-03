import type { ConfigSalle } from '../types';
import { explorerLUnivers } from './explorer-l-univers';
import { numeriquePourTous } from './le-numerique-pour-tous';
import { soigner } from './soigner';

/** Registre des salles : ajoute ici la config de ta nouvelle salle. */
export const SALLES: readonly ConfigSalle[] = [explorerLUnivers, soigner, numeriquePourTous];

/** Config d'une salle par son slug (undefined si la salle n'existe pas côté front). */
export function configSalle(slug: string | undefined): ConfigSalle | undefined {
  return SALLES.find((salle) => salle.slug === slug);
}
