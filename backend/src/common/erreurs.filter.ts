import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ErreurDto } from './erreur.dto';
import { normaliserErreur } from './erreurs';

/**
 * Filtre HTTP global : toutes les erreurs de l'API sortent au format ErreurDto.
 * Enregistré dans main.ts (useGlobalFilters) pour ne s'appliquer qu'au HTTP,
 * pas au transport du serveur MCP.
 */
@Catch()
export class ErreursFilter implements ExceptionFilter {
  private readonly logger = new Logger('Erreurs');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const requete = http.getRequest<Request>();
    const reponse = http.getResponse<Response>();
    const erreur = normaliserErreur(exception);

    if (erreur.statusCode >= 500) {
      this.logger.error(
        `${requete.method} ${requete.originalUrl}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const corps: ErreurDto = {
      ...erreur,
      path: requete.originalUrl,
      timestamp: new Date().toISOString(),
    };
    reponse.status(erreur.statusCode).json(corps);
  }
}
