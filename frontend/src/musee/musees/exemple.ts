import type { ConfigMusee } from '../visite3d/types';

/**
 * Petit musée d'exemple : trois salles reliées d'ouest en est.
 * Chaque salle vient du registre `musee/salles` (même config que la page /salles/:slug).
 */
export const museeExemple: ConfigMusee = {
  slug: 'exemple',
  titre: 'Le petit musée des réussites',
  description: "Trois salles à parcourir à pied : l'espace, la santé et le numérique, de 2007 à 2022.",
  salles: [
    { salle: 'explorer-l-univers', largeur: 12, profondeur: 10 },
    { salle: 'soigner', largeur: 9 },
    { salle: 'le-numerique-pour-tous', largeur: 9 },
  ],
};
