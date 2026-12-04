import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { useCasino } from '../../sauvegarde/CasinoContext';
import { decisionIa } from './des.ia';
import * as regles from './des.regles';
import type { Annonce, DecisionsDes, EtatDes } from './des.regles';

export interface ControleDesMenteurs {
  /** `null` : phase « mise », aucune partie en cours. Une partie terminée reste affichée jusqu'à « Nouvelle partie ». */
  etat: EtatDes | null;
  /** Montant crédité à la fin de la partie ; `null` tant qu'elle n'est pas finie. */
  gain: number | null;
  /** La plus petite surenchère possible, proposée par défaut au joueur ; `null` si ce n'est pas à lui d'annoncer. */
  premiereSurenchere: Annonce | null;
  /** Vrai si le joueur peut faire cette annonce maintenant. */
  annonceValide(annonce: Annonce): boolean;
  jouer(mise: number): void;
  annoncer(annonce: Annonce): void;
  accuser(): void;
  mancheSuivante(): void;
  /** Retour à la phase « mise », une fois la partie terminée. */
  nouvellePartie(): void;
}

const auJoueur = (etat: EtatDes | null): etat is EtatDes => etat?.statut === 'en-cours' && etat.tour === 'joueur';

/** Si c'est à l'IA, elle joue : une partie ne s'arrête jamais sur son tour. */
function repondreIa(etat: EtatDes): EtatDes {
  if (etat.statut !== 'en-cours' || etat.tour !== 'ia') return etat;
  const action = decisionIa(etat, hasardCrypto);
  return action.type === 'menteur' ? regles.accuser(etat, 'ia') : regles.annoncer(etat, 'ia', action.annonce);
}

/**
 * Contrôleur des Dés menteurs : état de la partie, hasard, débit, crédit et réponses de l'IA.
 * Une partie = une mise. L'IA répond dans le même gestionnaire que le joueur : quand l'écran se redessine,
 * c'est de nouveau au joueur, ou la manche est révélée. Chaque action relit l'état avec `lire()` :
 * deux clics avant le re-rendu ne jouent qu'une fois.
 */
export function useDesMenteurs(): ControleDesMenteurs {
  const { debiter, crediter } = useCasino();
  const { etat, lire, ecrire } = useEtatJeu<EtatDes | null>(null);

  // Seul endroit qui crédite : appelé une fois, au passage de la partie à « terminee »
  function appliquer(suivant: EtatDes) {
    ecrire(suivant);
    if (suivant.statut !== 'terminee' || suivant.gagnant === null) return;
    const gain = regles.gainDes(suivant);
    const decisions: DecisionsDes = { manches: suivant.manches, gagnant: suivant.gagnant };
    crediter(gain, 'des-menteurs', { mise: suivant.mise, gain, decisions });
  }

  // Une règle qui refuse l'action renvoie l'état inchangé : rien à écrire, et l'IA ne rejoue pas
  function jouerTour(regle: (courant: EtatDes) => EtatDes) {
    const courant = lire();
    if (courant === null) return;
    const suivant = regle(courant);
    if (suivant !== courant) appliquer(repondreIa(suivant));
  }

  return {
    etat,
    gain: etat?.statut === 'terminee' ? regles.gainDes(etat) : null,
    premiereSurenchere: auJoueur(etat) ? (regles.surencheresMinimales(etat.annonce, regles.totalDes(etat))[0] ?? null) : null,
    annonceValide: (annonce) => auJoueur(etat) && regles.estSurenchereValide(etat.annonce, annonce, regles.totalDes(etat)),
    jouer(mise) {
      if (lire() !== null || !debiter(mise)) return;
      appliquer(repondreIa(regles.nouvellePartie(mise, hasardCrypto)));
    },
    annoncer: (annonce) => jouerTour((courant) => regles.annoncer(courant, 'joueur', annonce)),
    accuser: () => jouerTour((courant) => regles.accuser(courant, 'joueur')),
    mancheSuivante: () => jouerTour((courant) => regles.mancheSuivante(courant, hasardCrypto)),
    nouvellePartie() {
      if (lire()?.statut === 'terminee') ecrire(null);
    },
  };
}
