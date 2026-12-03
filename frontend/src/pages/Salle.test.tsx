import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Salle from './Salle';

function afficher(chemin: string) {
  render(
    <MemoryRouter initialEntries={[chemin]}>
      <Routes>
        <Route path="/salles/:slug" element={<Salle />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('page Salle', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('affiche la salle, avec repli local si l’API ne répond pas', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('hors ligne')));
    afficher('/salles/explorer-l-univers');
    expect(screen.getByRole('status').textContent).toMatch(/chargement/i);
    expect(await screen.findByRole('heading', { level: 1, name: "Explorer l'Univers" })).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByRole('link', { name: 'Visiter en 3D' }).getAttribute('href')).toBe('/visite/exemple');
  });

  it('signale une salle inconnue', async () => {
    afficher('/salles/inconnue');
    expect(await screen.findByRole('heading', { level: 1, name: 'Salle introuvable' })).toBeTruthy();
    expect(screen.getByRole('link', { name: "Retour à l'accueil" })).toBeTruthy();
  });
});
