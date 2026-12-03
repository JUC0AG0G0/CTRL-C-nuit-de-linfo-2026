import { act } from 'react';
import { describe, expect, it } from 'vitest';

describe('point d’entrée', () => {
  it("monte l'application dans #root", async () => {
    const racine = document.createElement('div');
    racine.id = 'root';
    document.body.appendChild(racine);

    await act(async () => {
      await import('./main');
    });

    expect(racine.querySelector('main')).not.toBeNull();
  });
});
