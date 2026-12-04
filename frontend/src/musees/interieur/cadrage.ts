/** Cadrage de l'œuvre inspectée au milieu de la partie de l'écran que les panneaux laissent libre. Sans WebGL. */

/** Place prise par les panneaux sur chaque bord de la scène (en pixels). */
export interface Encombrement {
  gauche: number;
  droite: number;
  haut: number;
  bas: number;
}

/** Rectangle à l'écran (comme `getBoundingClientRect`), relatif au coin haut-gauche de la scène. */
export interface Rectangle {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const SANS_ENCOMBREMENT: Encombrement = { gauche: 0, droite: 0, haut: 0, bas: 0 };

/** Champ vertical de la caméra d'inspection (degrés). */
export const CHAMP_INSPECTION = 40;
/** Les œuvres sont ramenées à une sphère de ce rayon (mètres). */
export const RAYON_INSPECTION = 0.8;
/** Part de la zone libre que l'œuvre occupe (son diamètre). */
const REMPLISSAGE = 0.7;
/** La zone libre garde au moins cette part de l'écran, même si les panneaux le couvrent presque. */
const LIBRE_MIN = 0.3;

const borner = (v: number, max: number) => Math.min(max, Math.max(0, v));

/**
 * Bords de la scène pris par des panneaux : chaque panneau est rangé du côté qui laisse le plus de place libre
 * (le cartel à droite sur ordinateur, en bas sur mobile ; la liste à gauche ou en bas).
 */
export function encombrement(largeur: number, hauteur: number, panneaux: readonly Rectangle[]): Encombrement {
  const resultat = { ...SANS_ENCOMBREMENT };
  for (const p of panneaux) {
    const r = { left: borner(p.left, largeur), right: borner(p.right, largeur), top: borner(p.top, hauteur), bottom: borner(p.bottom, hauteur) };
    if (r.right - r.left <= 0 || r.bottom - r.top <= 0) continue;
    const coupes: [keyof Encombrement, number, number][] = [
      ['gauche', r.right, (largeur - r.right) * hauteur],
      ['droite', largeur - r.left, r.left * hauteur],
      ['haut', r.bottom, (hauteur - r.bottom) * largeur],
      ['bas', hauteur - r.top, r.top * largeur],
    ];
    const [cote, place] = coupes.reduce((meilleure, c) => (c[2] > meilleure[2] ? c : meilleure), coupes[0]);
    resultat[cote] = Math.max(resultat[cote], place);
  }
  return resultat;
}

export interface Cadrage {
  /** Décalage de la vue (pixels, comme `setViewOffset`) : l'œuvre, au centre de la scène 3D, arrive au centre de la zone libre. */
  decalageX: number;
  decalageY: number;
  /** Distance de la caméra pour que l'œuvre tienne dans la zone libre. */
  distance: number;
}

/** Décalage et recul de la caméra d'inspection pour centrer l'œuvre dans la zone libre. */
export function cadrage(largeur: number, hauteur: number, e: Encombrement): Cadrage {
  const libreX = Math.max(largeur * LIBRE_MIN, largeur - e.gauche - e.droite);
  const libreY = Math.max(hauteur * LIBRE_MIN, hauteur - e.haut - e.bas);
  // Si la zone libre a été agrandie au minimum, on la recentre sur l'écran.
  const centreX = libreX > largeur - e.gauche - e.droite ? largeur / 2 : e.gauche + libreX / 2;
  const centreY = libreY > hauteur - e.haut - e.bas ? hauteur / 2 : e.haut + libreY / 2;
  const tangente = Math.tan(((CHAMP_INSPECTION / 2) * Math.PI) / 180);
  const diametre = REMPLISSAGE * Math.min(libreX, libreY);
  return {
    decalageX: largeur / 2 - centreX,
    decalageY: hauteur / 2 - centreY,
    distance: (RAYON_INSPECTION * hauteur) / (tangente * diametre),
  };
}
