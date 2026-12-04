import { Logger } from '@nestjs/common';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { normaliserErreur } from '../common/erreurs';
import { pourVisiteur } from './pour-visiteur';

const journal = new Logger('OutilsMcp');

/**
 * Exécute un outil et met son résultat au format MCP, réduit au contenu
 * lisible par un visiteur (aucun champ technique, voir `pourVisiteur`).
 * Les erreurs attendues (404, 400) renvoient leur message à l'IA pour qu'elle
 * corrige sa demande ; les erreurs inattendues ne révèlent aucun détail interne.
 */
export async function executer(
  action: () => Promise<unknown>,
): Promise<CallToolResult> {
  try {
    const donnees = await action();
    return { content: [{ type: 'text', text: JSON.stringify(pourVisiteur(donnees)) }] };
  } catch (exception) {
    const erreur = normaliserErreur(exception);
    if (erreur.statusCode >= 500) {
      journal.error(
        'Outil MCP en échec',
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    return { isError: true, content: [{ type: 'text', text: erreur.message }] };
  }
}

/** Refus volontaire (jeton, limite…) : le message explique à l'IA quoi faire. */
export function refuser(message: string): CallToolResult {
  return { isError: true, content: [{ type: 'text', text: message }] };
}
