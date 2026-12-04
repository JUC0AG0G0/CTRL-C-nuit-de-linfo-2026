import { useEffect, useRef, useState } from 'react';
import { hasardCrypto } from '../../commun/hasard';
import { useEtatJeu } from '../../commun/useEtatJeu';
import { BONNETEAU_DUREE_NOIR_MS } from '../../economie.config';
import { useCasino } from '../../sauvegarde/CasinoContext';
import * as regles from './bonneteau.regles';
import type { ChoixFinal, EtatBonneteau, Gobelet } from './bonneteau.regles';

/** « allumee » : la carte est montrée ; « noir » : les gobelets sont mélangés ; « eteinte » : on joue. */
export type Lumiere = 'allumee' | 'noir' | 'eteinte';

export interface PartieBonneteau {
  regles: EtatBonneteau;
  lumiere: Lumiere;
}

export interface ControleBonneteau {
  /** `null` : phase « mise », aucune partie en cours. */
  partie: PartieBonneteau | null;
  /** Manches terminées pendant la visite (l'historique, plafonné, ne peut pas les compter). */
  manchesTerminees: number;
  /** La règle l'autorise ET le solde couvre une seconde mise. */
  peutDoubler: boolean;
  jouer(mise: number): void;
  eteindreLumiere(): void;
  choisir(gobelet: Gobelet): void;
  doubler(): void;
  decider(decision: ChoixFinal): void;
  /** Retour à la phase « mise ». */
  nouvellePartie(): void;
}

/**
 * Contrôleur du Bonneteau : état de la partie, hasard, minuteur du noir, débits et crédit.
 * Chaque action relit la partie avec `lire()` : deux clics avant le re-rendu ne jouent qu'une fois.
 */
export function useBonneteau(): ControleBonneteau {
  const { solde, debiter, crediter } = useCasino();
  const { etat: partie, lire, ecrire } = useEtatJeu<PartieBonneteau | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [manchesTerminees, setManchesTerminees] = useState(0);

  // Quitter la page pendant le noir : le minuteur ne doit plus écrire dans un composant démonté
  useEffect(
    () => () => {
      if (minuteur.current !== null) clearTimeout(minuteur.current);
    },
    [],
  );

  function rallumer() {
    minuteur.current = null;
    const courante = lire();
    if (courante?.lumiere === 'noir') ecrire({ ...courante, lumiere: 'eteinte' });
  }

  return {
    partie,
    manchesTerminees,
    peutDoubler: partie !== null && regles.peutDoubler(partie.regles) && solde >= partie.regles.mise,
    jouer(mise) {
      if (lire() !== null || !debiter(mise)) return;
      ecrire({ regles: regles.placer(mise, hasardCrypto), lumiere: 'allumee' });
    },
    eteindreLumiere() {
      const courante = lire();
      if (courante?.lumiere !== 'allumee') return;
      ecrire({ ...courante, lumiere: 'noir' });
      minuteur.current = setTimeout(rallumer, BONNETEAU_DUREE_NOIR_MS);
    },
    choisir(gobelet) {
      const courante = lire();
      if (courante?.lumiere !== 'eteinte') return;
      ecrire({ ...courante, regles: regles.choisir(courante.regles, gobelet, hasardCrypto) });
    },
    doubler() {
      const courante = lire();
      if (!courante || !regles.peutDoubler(courante.regles) || !debiter(courante.regles.mise)) return;
      ecrire({ ...courante, regles: regles.doubler(courante.regles) });
    },
    decider(decision) {
      const courante = lire();
      if (courante === null) return;
      const suivant = regles.decider(courante.regles, decision);
      // Seul endroit qui crédite : decider ne passe qu'une fois à « terminee »
      if (suivant === courante.regles) return;
      ecrire({ ...courante, regles: suivant });
      setManchesTerminees((n) => n + 1);
      crediter(suivant.gain, 'bonneteau', {
        mise: suivant.mise,
        gain: suivant.gain,
        decisions: { decision, gagne: suivant.gagne === true, aDouble: suivant.aDouble },
      });
    },
    nouvellePartie: () => ecrire(null),
  };
}
