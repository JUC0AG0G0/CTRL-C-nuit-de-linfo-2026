import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
    // jsdom ne sait pas défiler : on remplace scrollTo, appelé à chaque changement de page.
    vi.stubGlobal('scrollTo', vi.fn());
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each([
    ['/', /musée des réussites/i],
    ['/a-propos', /à propos/i],
    ['/mentions-legales', /mentions légales/i],
    ['/confidentialite', /politique de confidentialité/i],
    ['/musee/louvre', /louvre/i],
    ['/musee/metropolitan', /le met/i],
    ['/guide-ia', /brancher une ia/i],
    ['/parcours', /visites guidées/i],
    ['/parcours/essentiel', /visite/i],
    ['/musee/musee-egyptien', /musée égyptien du caire/i],
    ['/musee/musee-du-palais', /le musée du palais/i],
    ['/musee/masp', /masp/i],
    ['/boutique', /boutique/i],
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

  it('ouvre un cartel du MASP depuis la liste sans WebGL', async () => {
    afficher('/musee/masp');
    fireEvent.click(await screen.findByRole('button', { name: /Nouveau genre musical mondialement populaire/i }, ATTENTE));
    const cartel = screen.getByRole('dialog', { name: /Nouveau genre musical mondialement populaire/i });
    expect(cartel.textContent).toContain('musique');
    expect(cartel.textContent).toContain('2032');
    expect(cartel.textContent).toContain('Anticipation');
  });

  it("le bouton Explorer de l'accueil ouvre la page d'exploration", async () => {
    afficher('/');
    expect(await screen.findByRole('heading', { level: 1, name: /musée des réussites/i }, ATTENTE)).toBeTruthy();
    expect(await screen.findByRole('heading', { level: 1, name: /tour du monde/i }, ATTENTE)).toBeTruthy();
    // jsdom n'a pas WebGL : la page affiche le message de repli.
    expect(await screen.findByRole('alert', {}, ATTENTE)).toBeTruthy();
  });

  it('ne rejoue pas l’intro : à la visite suivante, « / » montre directement la planète', async () => {
    afficher('/');
    expect(await screen.findByRole('heading', { level: 1, name: /tour du monde/i }, ATTENTE)).toBeTruthy();
    cleanup();

    afficher('/');
    expect(screen.queryByRole('heading', { level: 1, name: /musée des réussites/i })).toBeNull();
    expect(await screen.findByRole('heading', { level: 1, name: /tour du monde/i }, ATTENTE)).toBeTruthy();
  });

  it.each(['/exploration', '/page-qui-nexiste-pas', '/musee/inconnu'])('%s renvoie vers l’accueil', async (chemin) => {
    const memoire = createMemoryRouter(router.routes, { initialEntries: [chemin] });
    render(<RouterProvider router={memoire} />);
    await waitFor(() => expect(memoire.state.location.pathname).toBe('/'));
  });

  it('ouvre chaque nouvelle page en haut, même si on avait défilé', async () => {
    const defiler = vi.mocked(window.scrollTo);
    const memoire = createMemoryRouter(router.routes, { initialEntries: ['/a-propos'] });
    render(<RouterProvider router={memoire} />);
    await screen.findByRole('heading', { level: 1, name: /à propos/i }, ATTENTE);
    defiler.mockClear();
    await act(() => memoire.navigate('/mentions-legales'));
    await screen.findByRole('heading', { level: 1, name: /mentions légales/i }, ATTENTE);
    expect(defiler).toHaveBeenCalledWith(0, 0);
  });
});
