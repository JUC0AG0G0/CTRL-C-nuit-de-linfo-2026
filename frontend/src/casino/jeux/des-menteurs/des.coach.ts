import { formater, MESSAGES_DES, pourcentage } from '../../coach/messages';
import { DES_SEUIL_COACH_ACCUSATION, DES_SEUIL_COACH_ANNONCE } from '../../economie.config';
import type { MessageCoach } from '../../types';
import { type Annonce, compter, probaAnnonceVraie } from './des.regles';

type CodeDes = keyof typeof MESSAGES_DES;

/** « 1 dé », « 3 dés ». */
const des = (n: number) => `${n} dé${n > 1 ? 's' : ''}`;

function message(code: CodeDes, variables: Record<string, string | number>): MessageCoach {
  return { code, message: formater(MESSAGES_DES[code], variables) };
}

/**
 * Après « Menteur ! » du joueur, avec les dés d'avant la révélation : prévient si l'annonce était probable.
 * Une annonce probable implique au moins un dé du joueur à la bonne valeur (sans lui, P ≤ 1 − (5/6)^5 ≈ 0,598).
 */
export function coachAccusation(annonce: Annonce, desJoueur: readonly number[], nbDesIa: number): MessageCoach | null {
  const proba = probaAnnonceVraie(annonce, desJoueur, nbDesIa);
  if (proba < DES_SEUIL_COACH_ACCUSATION) return null;
  return message('accusation-probable', {
    proba: pourcentage(proba),
    k: des(compter(desJoueur, annonce.valeur)),
    valeur: annonce.valeur,
    n: des(nbDesIa),
  });
}

/** Après une annonce du joueur : prévient si elle avait peu de chances d'être vraie, vu ses dés. */
export function coachAnnonce(annonce: Annonce, desJoueur: readonly number[], nbDesIa: number): MessageCoach | null {
  const proba = probaAnnonceVraie(annonce, desJoueur, nbDesIa);
  if (proba >= DES_SEUIL_COACH_ANNONCE) return null;
  return message('annonce-improbable', {
    proba: pourcentage(proba),
    manque: des(annonce.quantite - compter(desJoueur, annonce.valeur)),
    valeur: annonce.valeur,
    n: nbDesIa,
  });
}
