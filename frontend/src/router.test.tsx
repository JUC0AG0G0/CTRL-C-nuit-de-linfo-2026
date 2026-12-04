import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from './router';

// La page d'exploration charge Three.js à la demande : on laisse le temps à l'import.
const ATTENTE = { timeout: 10_000 };

function afficher(chemin: string) {
  const memoire = createMemoryRouter(router.routes, { initialEntries: [chemin] });
  render(<RouterProvider router={memoire} />);
}

describe('routes du site', { timeout: 20_000 }, () => {
  beforeEach(() => {
    // La page « À propos » interroge l'API GitHub : on la neutralise.
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each([
    ['/', /musée des réussites/i],
    ['/connexion', /ton profil de visite/i],
    ['/a-propos', /à propos/i],
    ['/mentions-legales', /mentions légales/i],
    ['/confidentialite', /politique de confidentialité/i],
    ['/exploration', /exploration/i],
    ['/musee/louvre', /louvre/i],
    ['/musee/metropolitan', /le met/i],
    ['/guide-ia', /brancher une ia/i],
    ['/parcours/essentiel', /visite/i],
    ['/musee/musee-egyptien', /musée égyptien du caire/i],
    ['/musee/musee-du-palais', /le musée du palais/i],
  ])('%s affiche son titre', async (chemin, titre) => {
    afficher(chemin);
    expect(await screen.findByRole('heading', { level: 1, name: titre }, ATTENTE)).toBeTruthy();
  });

  it('ouvre un cartel du Caire depuis la liste sans WebGL', async () => {
    afficher('/musee/musee-egyptien');
    fireEvent.click(await screen.findByRole('button', { name: /matière noire/i }, ATTENTE));
    const cartel = screen.getByRole('dialog', { name: /matière noire/i });
    expect(cartel.textContent).toContain('physique');
    expect(cartel.textContent).toContain('2037');
  });

  it("l'accueil ouvre automatiquement la page d'exploration", async () => {
    afficher('/');
    expect(await screen.findByRole('heading', { level: 1, name: /musée des réussites/i }, ATTENTE)).toBeTruthy();
    expect(await screen.findByRole('heading', { level: 1, name: /exploration/i }, ATTENTE)).toBeTruthy();
    // jsdom n'a pas WebGL : la page affiche le message de repli.
    expect(await screen.findByRole('alert', {}, ATTENTE)).toBeTruthy();
  });
});
