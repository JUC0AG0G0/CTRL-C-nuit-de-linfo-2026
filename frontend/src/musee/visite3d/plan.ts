import { accrocher } from '../components/MurOeuvres';
import type { Oeuvre } from '../types';
import type { Boite, Piece, Piedestal, PlanMusee, SalleChargee, Tableau } from './types';

export const HAUTEUR_MURS = 3.2;
export const EPAISSEUR = 0.2;
/** Largeur des ouvertures entre deux salles. */
export const LARGEUR_PORTE = 2.4;
export const LARGEUR_DEFAUT = 10;
export const PROFONDEUR_DEFAUT = 8;
/** Hauteur du centre des tableaux. */
export const HAUTEUR_TABLEAUX = 1.7;
/** Demi-côté de la zone bloquée autour d'un piédestal. */
const DEMI_PIEDESTAL = 0.7;
/** Décalage des tableaux devant la face du mur. */
const DECOLLEMENT = 0.06;

interface PanMur {
  /** Axe le long duquel on accroche. */
  axe: 'x' | 'z';
  fixe: number;
  debut: number;
  fin: number;
  rotationY: number;
}

const boite = (minX: number, maxX: number, minZ: number, maxZ: number): Boite => ({ minX, maxX, minZ, maxZ });

/** Murs d'accrochage d'une pièce : nord et sud, plus l'ouest pour la première et l'est pour la dernière. */
function pansDeMur(piece: Piece, premiere: boolean, derniere: boolean): PanMur[] {
  const { x, largeur, profondeur } = piece;
  const pans: PanMur[] = [
    { axe: 'x', fixe: -profondeur / 2 + DECOLLEMENT, debut: x, fin: x + largeur, rotationY: 0 },
    { axe: 'x', fixe: profondeur / 2 - DECOLLEMENT, debut: x, fin: x + largeur, rotationY: Math.PI },
  ];
  if (premiere) pans.push({ axe: 'z', fixe: x + DECOLLEMENT, debut: -profondeur / 2, fin: profondeur / 2, rotationY: Math.PI / 2 });
  if (derniere)
    pans.push({ axe: 'z', fixe: x + largeur - DECOLLEMENT, debut: -profondeur / 2, fin: profondeur / 2, rotationY: -Math.PI / 2 });
  return pans;
}

/** Répartit les œuvres à tour de rôle sur les pans, espacées régulièrement. */
export function accrocherTableaux(oeuvres: readonly Oeuvre[], pans: readonly PanMur[]): Tableau[] {
  const parPan: Oeuvre[][] = pans.map(() => []);
  oeuvres.forEach((oeuvre, i) => parPan[i % pans.length].push(oeuvre));
  return pans.flatMap((pan, p) => {
    const liste = parPan[p];
    return liste.map((oeuvre, i) => {
      const le = pan.debut + ((i + 1) * (pan.fin - pan.debut)) / (liste.length + 1);
      const [x, z] = pan.axe === 'x' ? [le, pan.fixe] : [pan.fixe, le];
      return { slug: oeuvre.slug, titre: oeuvre.titre, annee: oeuvre.annee, x, z, rotationY: pan.rotationY };
    });
  });
}

/** Mur séparant deux pièces, percé d'une porte au centre. */
function murMitoyen(x: number, profondeur: number): Boite[] {
  const e = EPAISSEUR / 2;
  const bord = profondeur / 2 + EPAISSEUR;
  return [boite(x - e, x + e, -bord, -LARGEUR_PORTE / 2), boite(x - e, x + e, LARGEUR_PORTE / 2, bord)];
}

/**
 * Plan du musée : les salles sont alignées d'ouest en est, centrées sur z = 0,
 * et reliées par une porte. Les œuvres 3D de chaque salle vont sur des piédestaux,
 * les autres sont accrochées aux murs.
 */
export function construirePlan(salles: readonly SalleChargee[]): PlanMusee {
  const pieces: Piece[] = [];
  let x = 0;
  for (const s of salles) {
    const largeur = s.largeur ?? LARGEUR_DEFAUT;
    const profondeur = s.profondeur ?? PROFONDEUR_DEFAUT;
    pieces.push({ slug: s.config.slug, nom: s.config.salle.nom, x, largeur, profondeur, couleurSol: s.config.theme.mur });
    x += largeur;
  }

  const murs: Boite[] = [];
  const tableaux: Tableau[] = [];
  const piedestaux: Piedestal[] = [];

  pieces.forEach((piece, i) => {
    const { largeur, profondeur } = piece;
    const d = profondeur / 2;
    murs.push(
      boite(piece.x, piece.x + largeur, -d - EPAISSEUR, -d),
      boite(piece.x, piece.x + largeur, d, d + EPAISSEUR),
    );
    if (i === 0) murs.push(boite(piece.x - EPAISSEUR, piece.x, -d - EPAISSEUR, d + EPAISSEUR));
    const suivante = pieces[i + 1];
    if (suivante) murs.push(...murMitoyen(piece.x + largeur, Math.max(profondeur, suivante.profondeur)));
    else murs.push(boite(piece.x + largeur, piece.x + largeur + EPAISSEUR, -d - EPAISSEUR, d + EPAISSEUR));

    const { config, oeuvres } = salles[i];
    const parSlug = new Map(oeuvres.map((o) => [o.slug, o]));
    const centre = piece.x + largeur / 2;
    for (const objet of config.objets3D) {
      const oeuvre = parSlug.get(objet.slug);
      if (oeuvre) piedestaux.push({ ...objet, titre: oeuvre.titre, position: [centre + objet.position[0], objet.position[1]] });
    }
    const surPiedestal = new Set(config.objets3D.map((o) => o.slug));
    const aAccrocher = accrocher(oeuvres, config.mur)
      .map((a) => a.oeuvre)
      .filter((o) => !surPiedestal.has(o.slug));
    tableaux.push(...accrocherTableaux(aAccrocher, pansDeMur(piece, i === 0, i === pieces.length - 1)));
  });

  const blocs = piedestaux.map(({ position: [px, pz] }) =>
    boite(px - DEMI_PIEDESTAL, px + DEMI_PIEDESTAL, pz - DEMI_PIEDESTAL, pz + DEMI_PIEDESTAL),
  );

  return {
    pieces,
    murs,
    obstacles: [...murs, ...blocs],
    tableaux,
    piedestaux,
    // Entrée côté ouest de la première salle, regard vers l'est.
    depart: { x: 1.5, z: 0, angle: -Math.PI / 2 },
    hauteur: HAUTEUR_MURS,
  };
}

/** Pièce où se trouve le point (x, z), ou undefined (dans un mur, dehors). */
export function pieceA(plan: Pick<PlanMusee, 'pieces'>, x: number, z: number): Piece | undefined {
  return plan.pieces.find((p) => x >= p.x && x < p.x + p.largeur && Math.abs(z) <= p.profondeur / 2);
}
