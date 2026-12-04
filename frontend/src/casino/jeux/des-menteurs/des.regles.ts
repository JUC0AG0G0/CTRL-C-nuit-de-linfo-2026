import type { Hasard } from '../../commun/hasard';
import { binomialeAuMoins } from '../../commun/probabilites';
import { DES_FACES, DES_GAIN, DES_NOMBRE } from '../../economie.config';

export type Acteur = 'joueur' | 'ia';

/** « Au moins `quantite` dés, sur toute la table, montrent `valeur`. » */
export interface Annonce {
  quantite: number;
  valeur: number;
}

export interface ResultatManche {
  accusateur: Acteur;
  annonce: Annonce;
  /** Nombre de dés de la table montrant la valeur annoncée. */
  compte: number;
  perdant: Acteur;
  /** Les dés révélés, avant la perte d'un dé. */
  desJoueur: number[];
  desIa: number[];
}

export interface EtatDes {
  mise: number;
  desJoueur: number[];
  desIa: number[];
  tour: Acteur;
  annonce: Annonce | null;
  auteurAnnonce: Acteur | null;
  statut: 'en-cours' | 'revelation' | 'terminee';
  dernierResultat: ResultatManche | null;
  /** Nombre de manches résolues par un « Menteur ! ». */
  manches: number;
  gagnant: Acteur | null;
}

/** Ce que l'historique garde d'une partie (relu par le coach). */
export interface DecisionsDes {
  manches: number;
  gagnant: Acteur;
}

export const adversaire = (acteur: Acteur): Acteur => (acteur === 'joueur' ? 'ia' : 'joueur');

export function lancer(nombre: number, hasard: Hasard): number[] {
  return Array.from({ length: nombre }, () => hasard.entier(DES_FACES) + 1);
}

/** Les 1 sont une valeur comme les autres : pas de joker. */
export function compter(des: readonly number[], valeur: number): number {
  return des.filter((de) => de === valeur).length;
}

export function totalDes(etat: EtatDes): number {
  return etat.desJoueur.length + etat.desIa.length;
}

const estEntre = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

/** q' > q (n'importe quelle valeur), ou q' = q avec v' > v ; 1 ≤ q' ≤ total et 1 ≤ v' ≤ 6. */
export function estSurenchereValide(precedente: Annonce | null, nouvelle: Annonce, total: number): boolean {
  if (!estEntre(nouvelle.quantite, 1, total) || !estEntre(nouvelle.valeur, 1, DES_FACES)) return false;
  if (precedente === null) return true;
  return (
    nouvelle.quantite > precedente.quantite ||
    (nouvelle.quantite === precedente.quantite && nouvelle.valeur > precedente.valeur)
  );
}

/** Pour chaque valeur, la plus petite quantité valide ; les valeurs sans surenchère possible sont omises. */
export function surencheresMinimales(precedente: Annonce | null, total: number): Annonce[] {
  const annonces: Annonce[] = [];
  for (let valeur = 1; valeur <= DES_FACES; valeur++) {
    let quantite = 1;
    if (precedente !== null) quantite = valeur > precedente.valeur ? precedente.quantite : precedente.quantite + 1;
    if (quantite <= total) annonces.push({ quantite, valeur });
  }
  return annonces;
}

/** P(l'annonce est vraie) vue par celui qui a `mesDes` : les dés adverses suivent une Bin(n, 1/6). */
export function probaAnnonceVraie(annonce: Annonce, mesDes: readonly number[], nbDesAdverses: number): number {
  return binomialeAuMoins(nbDesAdverses, 1 / DES_FACES, annonce.quantite - compter(mesDes, annonce.valeur));
}

/** Ordre des tirages : le premier joueur, puis les dés du joueur, puis ceux de l'IA. */
export function nouvellePartie(mise: number, hasard: Hasard): EtatDes {
  const tour: Acteur = hasard.entier(2) === 0 ? 'joueur' : 'ia';
  const desJoueur = lancer(DES_NOMBRE, hasard);
  const desIa = lancer(DES_NOMBRE, hasard);
  return {
    mise,
    desJoueur,
    desIa,
    tour,
    annonce: null,
    auteurAnnonce: null,
    statut: 'en-cours',
    dernierResultat: null,
    manches: 0,
    gagnant: null,
  };
}

const peutAgir = (etat: EtatDes, acteur: Acteur) => etat.statut === 'en-cours' && etat.tour === acteur;

export function annoncer(etat: EtatDes, acteur: Acteur, annonce: Annonce): EtatDes {
  if (!peutAgir(etat, acteur) || !estSurenchereValide(etat.annonce, annonce, totalDes(etat))) return etat;
  return { ...etat, annonce, auteurAnnonce: acteur, tour: adversaire(acteur) };
}

/** Révèle les dés : celui qui a tort perd un dé ; s'il n'en a plus, la partie est finie. */
export function accuser(etat: EtatDes, acteur: Acteur): EtatDes {
  const { annonce } = etat;
  if (!peutAgir(etat, acteur) || annonce === null) return etat;
  const compte = compter([...etat.desJoueur, ...etat.desIa], annonce.valeur);
  const perdant = compte >= annonce.quantite ? acteur : adversaire(acteur);
  const desJoueur = perdant === 'joueur' ? etat.desJoueur.slice(1) : etat.desJoueur;
  const desIa = perdant === 'ia' ? etat.desIa.slice(1) : etat.desIa;
  const plusDeDes = (perdant === 'joueur' ? desJoueur : desIa).length === 0;
  return {
    ...etat,
    desJoueur,
    desIa,
    tour: perdant,
    statut: plusDeDes ? 'terminee' : 'revelation',
    gagnant: plusDeDes ? adversaire(perdant) : null,
    manches: etat.manches + 1,
    dernierResultat: { accusateur: acteur, annonce, compte, perdant, desJoueur: etat.desJoueur, desIa: etat.desIa },
  };
}

/** Relance les dés restants (joueur puis IA) ; le perdant de la manche précédente commence. */
export function mancheSuivante(etat: EtatDes, hasard: Hasard): EtatDes {
  if (etat.statut !== 'revelation') return etat;
  const desJoueur = lancer(etat.desJoueur.length, hasard);
  const desIa = lancer(etat.desIa.length, hasard);
  return { ...etat, desJoueur, desIa, statut: 'en-cours', annonce: null, auteurAnnonce: null, dernierResultat: null };
}

export function gainDes(etat: EtatDes): number {
  return etat.gagnant === 'joueur' ? etat.mise * DES_GAIN : 0;
}
