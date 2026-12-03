import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Oeuvre } from '../types';
import { useOeuvreSelectionnee } from './useOeuvreSelectionnee';
import { fusionnerOeuvres, useSalle } from './useSalle';

function repondre(corps: unknown) {
  const fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(corps) });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const resume = (slug: string, extra: Partial<Oeuvre> = {}): Oeuvre => ({
  slug,
  titre: slug,
  annee: 2020,
  resume: '',
  domaine: null,
  imageUrl: null,
  imageAlt: null,
  salle: null,
  ...extra,
});

afterEach(() => vi.unstubAllGlobals());

describe('fusionnerOeuvres', () => {
  it("garde l'ordre et les valeurs de l'API en complétant avec le local", () => {
    const api = [resume('b', { titre: 'B api' }), resume('z')];
    const locales = [resume('b', { titre: 'B local', rare: true, description: 'd' })];
    expect(fusionnerOeuvres(api, locales)).toEqual([
      resume('b', { titre: 'B api', rare: true, description: 'd' }),
      resume('z'),
    ]);
  });
});

describe('useSalle', () => {
  it('signale une salle sans configuration', async () => {
    const { result } = renderHook(() => useSalle('inconnue'));
    await waitFor(() => expect(result.current.statut).toBe('introuvable'));
  });

  it("charge la salle depuis l'API", async () => {
    repondre({ slug: 'explorer-l-univers', nom: 'API', oeuvres: [resume('boson-de-higgs')] });
    const { result } = renderHook(() => useSalle('explorer-l-univers'));
    expect(result.current.statut).toBe('chargement');
    await waitFor(() => expect(result.current.statut).toBe('pret'));
    if (result.current.statut !== 'pret') throw new Error();
    expect(result.current.source).toBe('api');
    expect(result.current.salle.nom).toBe('API');
    expect(result.current.oeuvres[0].description).toMatch(/ATLAS/);
  });

  it("se replie sur les données locales si l'API échoue", async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('hors ligne')));
    const { result } = renderHook(() => useSalle('explorer-l-univers'));
    await waitFor(() => expect(result.current.statut).toBe('pret'));
    if (result.current.statut !== 'pret') throw new Error();
    expect(result.current.source).toBe('local');
    expect(result.current.oeuvres).toHaveLength(5);
  });

  it("signale l'erreur si le chargement échoue sans repli", async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('stop', 'AbortError')));
    const { result } = renderHook(() => useSalle('explorer-l-univers'));
    await waitFor(() => expect(result.current).toEqual({ statut: 'introuvable', message: 'stop' }));
  });

  it("ignore la réponse d'une salle quittée", async () => {
    const fetch = vi.fn().mockReturnValue(new Promise(() => {}));
    vi.stubGlobal('fetch', fetch);
    const { result, unmount } = renderHook(() => useSalle('explorer-l-univers'));
    unmount();
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    expect(result.current.statut).toBe('chargement');
  });
});

describe('useOeuvreSelectionnee', () => {
  it('ouvre et ferme une œuvre déjà complète sans appel réseau', () => {
    const fetch = repondre({});
    const { result } = renderHook(() => useOeuvreSelectionnee([resume('a', { description: 'd' })]));
    expect(result.current.oeuvre).toBeNull();
    act(() => result.current.ouvrir('a'));
    expect(result.current.oeuvre?.description).toBe('d');
    expect(result.current.chargement).toBe(false);
    act(() => result.current.fermer());
    expect(result.current.oeuvre).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('charge la fiche complète quand il manque la description', async () => {
    repondre(resume('a', { description: 'fiche', origine: 'ici' }));
    const { result } = renderHook(() => useOeuvreSelectionnee([resume('a')]));
    act(() => result.current.ouvrir('a'));
    expect(result.current.chargement).toBe(true);
    await waitFor(() => expect(result.current.oeuvre?.origine).toBe('ici'));
    expect(result.current.chargement).toBe(false);
  });

  it('garde le résumé si la fiche est introuvable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('hors ligne')));
    const { result } = renderHook(() => useOeuvreSelectionnee([resume('inconnue')]));
    act(() => result.current.ouvrir('inconnue'));
    await waitFor(() => expect(result.current.chargement).toBe(false));
    expect(result.current.oeuvre?.slug).toBe('inconnue');
  });

  it('annule le chargement si la fiche est fermée', () => {
    const fetch = vi.fn().mockReturnValue(new Promise(() => {}));
    vi.stubGlobal('fetch', fetch);
    const { result } = renderHook(() => useOeuvreSelectionnee([resume('a')]));
    act(() => result.current.ouvrir('a'));
    act(() => result.current.fermer());
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  });
});
