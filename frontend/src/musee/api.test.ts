import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Introuvable,
  lireJson,
  listerOeuvresDeSalle,
  listerSalles,
  recupererOeuvre,
  recupererSalle,
} from './api';

function repondre(corps: unknown, ok = true, status = 200) {
  const fetch = vi.fn().mockResolvedValue({ ok, status, json: () => Promise.resolve(corps) });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function echouer(erreur: unknown = new TypeError('réseau')) {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(erreur));
}

describe('api du musée', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lireJson préfixe /api et lève une erreur si la réponse est en échec', async () => {
    const fetch = repondre({ a: 1 });
    await expect(lireJson('/x')).resolves.toEqual({ a: 1 });
    expect(fetch).toHaveBeenCalledWith('/api/x', expect.objectContaining({ headers: { Accept: 'application/json' } }));
    repondre({}, false, 500);
    await expect(lireJson('/x')).rejects.toThrow('500');
  });

  it("listerSalles lit l'API puis se replie sur les données locales", async () => {
    repondre([{ slug: 'a' }]);
    await expect(listerSalles()).resolves.toEqual({ donnees: [{ slug: 'a' }], source: 'api' });
    echouer();
    const local = await listerSalles();
    expect(local.source).toBe('local');
    expect(local.donnees.map((s) => s.slug)).toContain('explorer-l-univers');
  });

  it('recupererSalle encode le slug et se replie sur la config locale', async () => {
    const fetch = repondre({ slug: 'a b' });
    await recupererSalle('a b');
    expect(fetch.mock.calls[0][0]).toBe('/api/salles/a%20b');
    repondre({}, false, 404);
    const local = await recupererSalle('explorer-l-univers');
    expect(local.source).toBe('local');
    expect(local.donnees.oeuvres).toHaveLength(5);
    await expect(recupererSalle('inconnue')).rejects.toBeInstanceOf(Introuvable);
  });

  it('listerOeuvresDeSalle renvoie les éléments de la page', async () => {
    const fetch = repondre({ items: [{ slug: 'o' }], total: 1, page: 1, parPage: 50 });
    await expect(listerOeuvresDeSalle('s')).resolves.toEqual({ donnees: [{ slug: 'o' }], source: 'api' });
    expect(fetch.mock.calls[0][0]).toBe('/api/oeuvres?salle=s&parPage=50');
    echouer();
    expect((await listerOeuvresDeSalle('explorer-l-univers')).donnees).toHaveLength(5);
    expect((await listerOeuvresDeSalle('vide')).donnees).toEqual([]);
  });

  it('recupererOeuvre se replie sur une œuvre locale', async () => {
    repondre({ slug: 'o', description: 'd' });
    expect((await recupererOeuvre('o')).source).toBe('api');
    echouer();
    const local = await recupererOeuvre('boson-de-higgs');
    expect(local).toMatchObject({ source: 'local', donnees: { origine: 'CERN (expériences ATLAS et CMS)' } });
    await expect(recupererOeuvre('nulle-part')).rejects.toThrow('introuvable');
  });

  it("ne se replie pas quand l'appel est annulé", async () => {
    echouer(new DOMException('annulé', 'AbortError'));
    await expect(recupererSalle('explorer-l-univers')).rejects.toMatchObject({ name: 'AbortError' });
  });
});
