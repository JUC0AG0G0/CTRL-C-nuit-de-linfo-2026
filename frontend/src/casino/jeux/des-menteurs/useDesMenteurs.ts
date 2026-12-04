import { useState } from 'react';
import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { DES_PRIX_INDICE } from '../../economie.config';
import { useCasino } from '../../sauvegarde/CasinoContext';
import type { MessageCoach } from '../../types';
import { coachAccusation, coachAnnonce } from './des.coach';
import { decisionIa } from './des.ia';
import * as regles from './des.regles';
import type { Annonce, DecisionsDes, EtatDes } from './des.regles';

/** Pourquoi le joueur ne peut pas acheter l'indice maintenant. */
export type RaisonSansIndice = 'sans-annonce' | 'deja-paye' | 'solde';

export interface ControleDesMenteurs {
  /** `null` : phase « mise », aucune partie en cours. Une partie terminée reste affichée jusqu'à « Nouvelle partie ». */
  etat: EtatDes | null;
  /** Montant crédité à la fin de la partie ; `null` tant qu'elle n'est pas finie. */
  gain: number | null;
  /** La plus petite surenchère possible, proposée par défaut au joueur ; `null` si ce n'est pas à lui d'annoncer. */
  premiereSurenchere: Annonce | null;
  /** Probabilité que l'annonce de l'IA soit vraie, vu les dés du joueur ; `null` tant que l'indice n'est pas payé. */
  indice: number | null;
  /** `null` : l'indice est à vendre. */
  raisonSansIndice: RaisonSansIndice | null;
  /** Commentaire du coach sur la dernière action du joueur. */
  coach: MessageCoach | null;
  /** Vrai si le joueur peut faire cette annonce maintenant. */
  annonceValide(annonce: Annonce): boolean;
  jouer(mise: number): void;
  annoncer(annonce: Annonce): void;
  accuser(): void;
  mancheSuivante(): void;
  /** Achète l'indice pour l'annonce en cours de l'IA ; une seule fois par annonce. */
  payerIndice(): void;
  /** Retour à la phase « mise », une fois la partie terminée. */
  nouvellePartie(): void;
}

const auJoueur = (etat: EtatDes | null): etat is EtatDes => etat?.statut === 'en-cours' && etat.tour === 'joueur';

/** Une annonce de l'IA attend la réponse du joueur : c'est elle que l'indice évalue. */
const faceAnnonceIa = (etat: EtatDes | null): etat is EtatDes & { annonce: Annonce } =>
  auJoueur(etat) && etat.annonce !== null && etat.auteurAnnonce === 'ia';

function raisonSansIndice(etat: EtatDes | null, indicePaye: boolean, solde: number): RaisonSansIndice | null {
  if (!faceAnnonceIa(etat)) return 'sans-annonce';
  if (indicePaye) return 'deja-paye';
  return solde < DES_PRIX_INDICE ? 'solde' : null;
}

/** Si c'est à l'IA, elle joue : une partie ne s'arrête jamais sur son tour. */
function repondreIa(etat: EtatDes): EtatDes {
  if (etat.statut !== 'en-cours' || etat.tour !== 'ia') return etat;
  const action = decisionIa(etat, hasardCrypto);
  return action.type === 'menteur' ? regles.accuser(etat, 'ia') : regles.annoncer(etat, 'ia', action.annonce);
}

/**
 * Contrôleur des Dés menteurs : état de la partie, hasard, débit, crédit, réponses de l'IA, indice et coach.
 * Une partie = une mise. L'IA répond dans le même gestionnaire que le joueur : quand l'écran se redessine,
 * c'est de nouveau au joueur, ou la manche est révélée. Chaque action relit l'état avec `lire()` :
 * deux clics avant le re-rendu ne jouent qu'une fois.
 * Chaque action du joueur remplace l'annonce de l'IA (ou clôt la manche) : elle efface l'indice payé
 * et remplace le message du coach, calculé avec les dés d'avant l'action.
 */
export function useDesMenteurs(): ControleDesMenteurs {
  const { solde, debiter, crediter } = useCasino();
  const { etat, lire, ecrire } = useEtatJeu<EtatDes | null>(null);
  const indicePaye = useEtatJeu(false);
  const [coach, setCoach] = useState<MessageCoach | null>(null);

  // Seul endroit qui crédite : appelé une fois, au passage de la partie à « terminee »
  function appliquer(suivant: EtatDes) {
    ecrire(suivant);
    if (suivant.statut !== 'terminee' || suivant.gagnant === null) return;
    const gain = regles.gainDes(suivant);
    const decisions: DecisionsDes = { manches: suivant.manches, gagnant: suivant.gagnant };
    crediter(gain, 'des-menteurs', { mise: suivant.mise, gain, decisions });
  }

  // Une règle qui refuse l'action renvoie l'état inchangé : rien à écrire, et l'IA ne rejoue pas
  function jouerTour(regle: (courant: EtatDes) => EtatDes, conseil?: (courant: EtatDes) => MessageCoach | null) {
    const courant = lire();
    if (courant === null) return;
    const suivant = regle(courant);
    if (suivant === courant) return;
    setCoach(conseil?.(courant) ?? null);
    indicePaye.ecrire(false);
    appliquer(repondreIa(suivant));
  }

  return {
    etat,
    gain: etat?.statut === 'terminee' ? regles.gainDes(etat) : null,
    premiereSurenchere: auJoueur(etat) ? (regles.surencheresMinimales(etat.annonce, regles.totalDes(etat))[0] ?? null) : null,
    indice: indicePaye.etat && faceAnnonceIa(etat) ? regles.probaAnnonceVraie(etat.annonce, etat.desJoueur, etat.desIa.length) : null,
    raisonSansIndice: raisonSansIndice(etat, indicePaye.etat, solde),
    coach,
    annonceValide: (annonce) => auJoueur(etat) && regles.estSurenchereValide(etat.annonce, annonce, regles.totalDes(etat)),
    jouer(mise) {
      if (lire() !== null || !debiter(mise)) return;
      setCoach(null);
      appliquer(repondreIa(regles.nouvellePartie(mise, hasardCrypto)));
    },
    annoncer: (annonce) =>
      jouerTour(
        (courant) => regles.annoncer(courant, 'joueur', annonce),
        (courant) => coachAnnonce(annonce, courant.desJoueur, courant.desIa.length),
      ),
    accuser: () =>
      jouerTour(
        (courant) => regles.accuser(courant, 'joueur'),
        // `accuser` n'agit que face à une annonce : `courant.annonce` est là
        (courant) => courant.annonce && coachAccusation(courant.annonce, courant.desJoueur, courant.desIa.length),
      ),
    mancheSuivante: () => jouerTour((courant) => regles.mancheSuivante(courant, hasardCrypto)),
    payerIndice() {
      if (!faceAnnonceIa(lire()) || indicePaye.lire() || !debiter(DES_PRIX_INDICE)) return;
      indicePaye.ecrire(true);
    },
    nouvellePartie() {
      if (lire()?.statut === 'terminee') ecrire(null);
    },
  };
}
