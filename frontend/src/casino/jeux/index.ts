import type { ComponentType } from 'react';
import type { SlugMusee } from '../types';
import Blackjack from './blackjack/Blackjack';
import Bonneteau from './bonneteau/Bonneteau';
import Bluff from './bluff/Bluff';
import DesMenteurs from './des-menteurs/DesMenteurs';
import Fusee from './fusee/Fusee';

/**
 * Vue 2D de chaque jeu, par musée. Chaque plan de jeu ajoute UNE ligne à la fin.
 * La future table 3D aura son propre registre, branché sur le même hook `use<Jeu>`.
 */
export const COMPOSANTS_JEUX: Partial<Record<SlugMusee, ComponentType>> = {
  blackjack: Blackjack,
  fusee: Fusee,
  bonneteau: Bonneteau,
  bluff: Bluff,
  'des-menteurs': DesMenteurs,
};
