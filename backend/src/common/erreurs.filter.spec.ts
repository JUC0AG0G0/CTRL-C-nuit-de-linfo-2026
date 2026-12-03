import { ArgumentsHost, Logger, NotFoundException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErreursFilter } from './erreurs.filter';

function hote() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', originalUrl: '/api/salles/x' }),
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('ErreursFilter', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renvoie l’erreur au format de l’API sans journaliser une 404', () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, status, json } = hote();

    new ErreursFilter().catch(new NotFoundException('Salle « x » introuvable'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        message: 'Salle « x » introuvable',
        path: '/api/salles/x',
        timestamp: expect.any(String),
      }),
    );
    expect(log).not.toHaveBeenCalled();
  });

  it('journalise les erreurs 500, y compris non standard', () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, status } = hote();

    new ErreursFilter().catch(new Error('boum'), host);
    new ErreursFilter().catch('panne', host);

    expect(status).toHaveBeenCalledWith(500);
    expect(log).toHaveBeenCalledWith('GET /api/salles/x', expect.stringContaining('boum'));
    expect(log).toHaveBeenCalledWith('GET /api/salles/x', 'panne');
  });
});
