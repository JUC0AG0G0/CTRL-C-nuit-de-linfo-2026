import { afterEach, describe, expect, it, vi } from 'vitest';
import { chargerParcours, listerParcours, ParcoursIntrouvable } from './api';

function repondre(status: number, corps: unknown = {}) {
  const fetchMock = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(corps) });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('chargerParcours', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('interroge l’API avec le slug encodé et renvoie la visite', async () => {
    const fetchMock = repondre(200, { slug: 'a b' });
    const signal = new AbortController().signal;

    await expect(chargerParcours('a b', signal)).resolves.toEqual({ slug: 'a b' });
    expect(fetchMock).toHaveBeenCalledWith('/api/parcours/a%20b', { signal });
  });

  it('signale une visite introuvable', async () => {
    repondre(404);
    const appel = chargerParcours('inconnue');
    await expect(appel).rejects.toBeInstanceOf(ParcoursIntrouvable);
    await expect(appel).rejects.toThrow('Parcours « inconnue » introuvable');
  });

  it('signale une autre erreur HTTP', async () => {
    repondre(500);
    await expect(chargerParcours('x')).rejects.toThrow('HTTP 500');
  });
});

describe('listerParcours', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renvoie les visites publiées', async () => {
    const fetchMock = repondre(200, [{ slug: 'essentiel' }]);
    const signal = new AbortController().signal;

    await expect(listerParcours(signal)).resolves.toEqual([{ slug: 'essentiel' }]);
    expect(fetchMock).toHaveBeenCalledWith('/api/parcours', { signal });
  });

  it('signale une erreur HTTP', async () => {
    repondre(503);
    await expect(listerParcours()).rejects.toThrow('HTTP 503');
  });
});
