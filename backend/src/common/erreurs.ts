import { HttpException, HttpStatus } from '@nestjs/common';
import { STATUS_CODES } from 'http';
import { QueryFailedError } from 'typeorm';
import { ErreurDto } from './erreur.dto';

export type ErreurNormalisee = Pick<
  ErreurDto,
  'statusCode' | 'error' | 'message' | 'details'
>;

/** Codes d'erreur Postgres traduits en erreurs HTTP compréhensibles. */
const ERREURS_POSTGRES: Record<string, { statut: number; message: string }> =
  {
    '23505': { statut: HttpStatus.CONFLICT, message: 'Cette ressource existe déjà' },
    '23503': {
      statut: HttpStatus.CONFLICT,
      message: 'Référence vers une ressource inexistante',
    },
    '22P02': { statut: HttpStatus.BAD_REQUEST, message: 'Format de valeur invalide' },
    '22007': { statut: HttpStatus.BAD_REQUEST, message: 'Format de date invalide' },
    '22008': { statut: HttpStatus.BAD_REQUEST, message: 'Date hors limites' },
  };

function construire(
  statusCode: number,
  message: string,
  details: string[] = [],
): ErreurNormalisee {
  return {
    statusCode,
    error: STATUS_CODES[statusCode] ?? 'Error',
    message,
    details,
  };
}

function depuisHttpException(exception: HttpException): ErreurNormalisee {
  const statut = exception.getStatus();
  const corps = exception.getResponse();
  if (typeof corps === 'string') return construire(statut, corps);

  const message = (corps as { message?: unknown }).message;
  // ValidationPipe renvoie la liste des erreurs dans `message`
  if (Array.isArray(message)) {
    return construire(statut, 'Paramètres invalides', message.map(String));
  }
  return construire(
    statut,
    typeof message === 'string' ? message : exception.message,
  );
}

function depuisErreurPostgres(
  exception: QueryFailedError,
): ErreurNormalisee | null {
  const code = (exception.driverError as { code?: unknown } | undefined)?.code;
  const connue = typeof code === 'string' ? ERREURS_POSTGRES[code] : undefined;
  return connue ? construire(connue.statut, connue.message) : null;
}

/**
 * Transforme n'importe quelle exception en erreur au format de l'API.
 * Les erreurs inattendues deviennent une 500 sans aucun détail interne.
 */
export function normaliserErreur(exception: unknown): ErreurNormalisee {
  if (exception instanceof HttpException) return depuisHttpException(exception);
  if (exception instanceof QueryFailedError) {
    const erreur = depuisErreurPostgres(exception);
    if (erreur) return erreur;
  }
  return construire(HttpStatus.INTERNAL_SERVER_ERROR, 'Erreur interne');
}
