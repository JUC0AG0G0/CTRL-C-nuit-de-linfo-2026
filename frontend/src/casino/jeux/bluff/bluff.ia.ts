import type { Hasard } from '../../commun/hasard';
import { BLUFF_ALPHA } from '../../economie.config';
import type { Valeur } from '../../types';
import { type ActionBluff, aQuiDeParler, type EtatBluff, sequence } from './bluff.regles';

/** Probabilités de miser avec le valet : en parlant en premier, et après un passe du joueur. */
export interface StrategieIa {
  bluffPremier: number;
  bluffSecond: number;
}

/** L'équilibre de Nash du poker de Kuhn (avec α = 1/6) : aucune stratégie du joueur ne gagne en moyenne contre elle. */
export const STRATEGIE_NASH: StrategieIa = { bluffPremier: BLUFF_ALPHA, bluffSecond: 1 / 3 };

/** Une action fixe, ou un tirage : `oui` avec la probabilité donnée, `non` sinon. */
type Regle =
  | ActionBluff
  | { probabilite: (strategie: StrategieIa) => number; oui: ActionBluff; non: ActionBluff };

/**
 * La table de décision (spec §10.3), indexée par la carte de l'IA puis par la séquence déjà jouée :
 * « » ouverture, « passer,miser » relance après son passe, « miser » face à une mise, « passer » après un passe.
 */
const TABLE: Partial<Record<Valeur, Readonly<Record<string, Regle>>>> = {
  valet: {
    '': { probabilite: (s) => s.bluffPremier, oui: 'miser', non: 'passer' },
    'passer,miser': 'se-coucher',
    miser: 'se-coucher',
    passer: { probabilite: (s) => s.bluffSecond, oui: 'miser', non: 'passer' },
  },
  dame: {
    '': 'passer',
    'passer,miser': { probabilite: () => BLUFF_ALPHA + 1 / 3, oui: 'suivre', non: 'se-coucher' },
    miser: { probabilite: () => 1 / 3, oui: 'suivre', non: 'se-coucher' },
    passer: 'passer',
  },
  roi: {
    '': { probabilite: () => 3 * BLUFF_ALPHA, oui: 'miser', non: 'passer' },
    'passer,miser': 'suivre',
    miser: 'suivre',
    passer: 'miser',
  },
};

/** Ne tire au hasard (une seule fois) que si la table le demande. */
export function decisionIa(etat: EtatBluff, strategie: StrategieIa, hasard: Hasard): ActionBluff {
  if (aQuiDeParler(etat) !== 'ia') throw new Error("Ce n'est pas à l'IA de parler");
  const regle = TABLE[etat.carteIa.valeur]?.[sequence(etat.actions)];
  if (regle === undefined) throw new Error(`Situation inconnue pour la carte ${etat.carteIa.code}`);
  if (typeof regle === 'string') return regle;
  return hasard.reel() < regle.probabilite(strategie) ? regle.oui : regle.non;
}
