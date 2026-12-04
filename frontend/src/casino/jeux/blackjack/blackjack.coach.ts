import { nomCarte } from '../../commun/cartes';
import { formater, MESSAGES_BLACKJACK, pourcentage } from '../../coach/messages';
import { BLACKJACK_SEUIL_ALERTE_RISQUE } from '../../economie.config';
import type { Carte, MessageCoach } from '../../types';
import { type ActionBlackjack, valeurMain } from './blackjack.regles';
import { strategieDeBase } from './blackjack.strategie';

/** Ce que le joueur savait au moment de choisir : sa main, la carte visible du croupier et le risque affiché. */
export interface ContexteDecision {
  action: ActionBlackjack;
  main: readonly Carte[];
  carteCroupier: Carte;
  risque: number;
}

type CodeBlackjack = keyof typeof MESSAGES_BLACKJACK;

function message(code: CodeBlackjack, variables: Record<string, string | number>): MessageCoach {
  return { code, message: formater(MESSAGES_BLACKJACK[code], variables) };
}

/** Un seul message par décision, par priorité : risque élevé, puis rester à 0 %, puis écart à la stratégie. */
export function coachBlackjack({ action, main, carteCroupier, risque }: ContexteDecision): MessageCoach | null {
  const variables = { total: valeurMain(main).total, risque: pourcentage(risque) };
  if (action === 'tirer' && risque >= BLACKJACK_SEUIL_ALERTE_RISQUE) return message('risque-eleve', variables);
  if (action === 'rester' && risque === 0) return message('rester-sans-risque', variables);
  const conseil = strategieDeBase(main, carteCroupier);
  if (conseil === action) return null;
  return message('hors-strategie', { ...variables, croupier: nomCarte(carteCroupier), conseil, action });
}
