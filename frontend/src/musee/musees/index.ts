import type { ConfigMusee } from '../visite3d/types';
import { museeExemple } from './exemple';

/** Registre des musées visitables en 3D. Le premier est celui de /visite. */
export const MUSEES: readonly ConfigMusee[] = [museeExemple];

/** Musée par son slug ; sans slug, le musée par défaut. */
export function configMusee(slug?: string): ConfigMusee | undefined {
  return slug === undefined ? MUSEES[0] : MUSEES.find((m) => m.slug === slug);
}
