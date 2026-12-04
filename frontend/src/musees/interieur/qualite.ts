/** Bascule automatique vers un niveau « léger » si la fréquence d'image reste trop basse. */

export type NiveauQualite = 'normal' | 'leger';

export interface MesureQualite {
  /** Ajoute la durée d'une image (s). Renvoie le niveau à appliquer. */
  image(dt: number): NiveauQualite;
  readonly niveau: NiveauQualite;
}

/**
 * Passe en « léger » quand la moyenne reste sous `seuil` images par seconde pendant `patience` secondes.
 * Ne revient pas en arrière : on évite de faire clignoter la qualité.
 */
export function creerMesureQualite(seuil = 35, patience = 4): MesureQualite {
  let niveau: NiveauQualite = 'normal';
  let lent = 0;
  let fenetre = 0;
  let images = 0;
  return {
    get niveau() {
      return niveau;
    },
    image(dt) {
      if (niveau === 'leger' || dt <= 0) return niveau;
      // Une image très longue (onglet repris, débogueur) ne compte pas.
      if (dt > 0.5) return niveau;
      fenetre += dt;
      images += 1;
      if (fenetre >= 1) {
        const fps = images / fenetre;
        lent = fps < seuil ? lent + fenetre : 0;
        fenetre = 0;
        images = 0;
        if (lent >= patience) niveau = 'leger';
      }
      return niveau;
    },
  };
}
