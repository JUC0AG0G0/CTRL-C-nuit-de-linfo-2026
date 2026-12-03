import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from './router';

function afficher(chemin: string) {
  const memoire = createMemoryRouter(router.routes, { initialEntries: [chemin] });
  render(<RouterProvider router={memoire} />);
}

describe('routes du site', () => {
  beforeEach(() => {
    // La page « À propos » interroge l'API GitHub : on la neutralise.
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each([
    ['/', /hello world/i],
    ['/a-propos', /à propos/i],
    ['/mentions-legales', /mentions légales/i],
    ['/confidentialite', /politique de confidentialité/i],
    ['/exploration', /exploration/i],
  ])('%s affiche son titre', async (chemin, titre) => {
    afficher(chemin);
    expect(await screen.findByRole('heading', { level: 1, name: titre })).toBeTruthy();
  });

  it("le lien de l'accueil ouvre la page d'exploration", async () => {
    afficher('/');
    fireEvent.click(screen.getByRole('link', { name: /explorer la planète/i }));
    expect(await screen.findByRole('heading', { level: 1, name: /exploration/i })).toBeTruthy();
    // jsdom n'a pas WebGL : la page affiche le message de repli.
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});
