import type { Hasard } from '../../commun/hasard';
import { DES_FACES, DES_SEUIL_MENTEUR, DES_TAUX_BLUFF } from '../../economie.config';
import { type Annonce, compter, type EtatDes, probaAnnonceVraie, surencheresMinimales, totalDes } from './des.regles';

export type ActionIa = { type: 'annoncer'; annonce: Annonce } | { type: 'menteur' };

const VALEURS = Array.from({ length: DES_FACES }, (_, i) => i + 1);

/** La valeur la plus présente dans ses dés (la plus haute en cas d'égalité), plus la part attendue chez l'adversaire. */
export function ouvertureIa(mesDes: readonly number[], nbDesAdverses: number): Annonce {
  let valeur = 1;
  for (const v of VALEURS) if (compter(mesDes, v) >= compter(mesDes, valeur)) valeur = v;
  return { quantite: compter(mesDes, valeur) + Math.floor(nbDesAdverses / DES_FACES), valeur };
}

interface Candidate {
  annonce: Annonce;
  proba: number;
}

/** Vrai si `a` passe avant `b` : plus forte probabilité, puis plus petite quantité, puis plus haute valeur. */
function meilleure(a: Candidate, b: Candidate): boolean {
  if (a.proba !== b.proba) return a.proba > b.proba;
  if (a.annonce.quantite !== b.annonce.quantite) return a.annonce.quantite < b.annonce.quantite;
  return a.annonce.valeur > b.annonce.valeur;
}

/**
 * Sans annonce, l'IA ouvre (sans hasard). Sinon, elle crie « Menteur ! » si l'annonce a moins de
 * DES_SEUIL_MENTEUR de chances d'être vraie, ou si rien ne la dépasse. Sinon, elle bluffe parfois sur
 * une valeur absente de ses dés ; le reste du temps, elle joue la surenchère minimale la plus probable.
 */
export function decisionIa(etat: EtatDes, hasard: Hasard): ActionIa {
  const { annonce, desIa } = etat;
  const nbDesJoueur = etat.desJoueur.length;
  if (annonce === null) return { type: 'annoncer', annonce: ouvertureIa(desIa, nbDesJoueur) };

  const candidates = surencheresMinimales(annonce, totalDes(etat));
  if (candidates.length === 0 || probaAnnonceVraie(annonce, desIa, nbDesJoueur) < DES_SEUIL_MENTEUR) {
    return { type: 'menteur' };
  }

  if (hasard.reel() < DES_TAUX_BLUFF) {
    const bluffs = candidates.filter((c) => compter(desIa, c.valeur) === 0);
    if (bluffs.length > 0) return { type: 'annoncer', annonce: bluffs[hasard.entier(bluffs.length)] };
  }

  const notees = candidates.map((c) => ({ annonce: c, proba: probaAnnonceVraie(c, desIa, nbDesJoueur) }));
  // `candidates` n'est pas vide ici (sinon l'IA a crié « Menteur ! ») : partir de la première est sûr
  const choisie = notees.reduce((retenue, c) => (meilleure(c, retenue) ? c : retenue), notees[0]);
  return { type: 'annoncer', annonce: choisie.annonce };
}
