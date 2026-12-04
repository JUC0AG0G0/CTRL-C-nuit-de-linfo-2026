import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';

describe('point d’entrée', () => {
  it("monte l'application dans #root", async () => {
    const racine = document.createElement('div');
    racine.id = 'root';
    document.body.appendChild(racine);
    // jsdom ne sait pas défiler : le routeur appelle scrollTo en ouvrant la page.
    vi.stubGlobal('scrollTo', vi.fn());

    await act(async () => {
      await import('./main');
    });

    expect(racine.querySelector('main')).not.toBeNull();
  });
});
