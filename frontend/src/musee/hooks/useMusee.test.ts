import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { museeExemple } from '../musees/exemple';
import type { ConfigMusee } from '../visite3d/types';
import { useMusee } from './useMusee';

afterEach(() => vi.unstubAllGlobals());

describe('useMusee', () => {
  it('signale un musée inconnu', () => {
    const { result } = renderHook(() => useMusee(undefined));
    expect(result.current.statut).toBe('erreur');
  });

  it("charge toutes les salles depuis l'API", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve({ ok: true, json: () => Promise.resolve({ slug: url.split('/').pop(), oeuvres: [] }) }),
      ),
    );
    const { result } = renderHook(() => useMusee(museeExemple));
    expect(result.current.statut).toBe('chargement');
    await waitFor(() => expect(result.current.statut).toBe('pret'));
    if (result.current.statut !== 'pret') throw new Error();
    expect(result.current.source).toBe('api');
    expect(result.current.salles.map((s) => [s.config.slug, s.largeur])).toEqual([
      ['explorer-l-univers', 12],
      ['soigner', 9],
      ['le-numerique-pour-tous', 9],
    ]);
  });

  it('se replie sur les données locales', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('hors ligne')));
    const { result } = renderHook(() => useMusee(museeExemple));
    await waitFor(() => expect(result.current.statut).toBe('pret'));
    if (result.current.statut !== 'pret') throw new Error();
    expect(result.current.source).toBe('local');
    expect(result.current.salles[1].oeuvres).toHaveLength(3);
  });

  it('signale une salle absente du registre', async () => {
    const casse: ConfigMusee = { ...museeExemple, salles: [{ salle: 'fantome' }] };
    const { result } = renderHook(() => useMusee(casse));
    await waitFor(() => expect(result.current.statut).toBe('erreur'));
  });

  it('annule le chargement au démontage', () => {
    const fetch = vi.fn().mockReturnValue(new Promise(() => {}));
    vi.stubGlobal('fetch', fetch);
    const { unmount } = renderHook(() => useMusee(museeExemple));
    unmount();
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  });
});
