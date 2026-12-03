import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const webgl = vi.hoisted(() => ({ disponible: true }));

vi.mock('../components/planete/Planete', () => ({ webglDisponible: () => webgl.disponible }));
vi.mock('../musee/visite3d/VisiteMusee3D', () => ({
  default: ({ onOuvrir, onIndisponible }: { onOuvrir: (s: string) => void; onIndisponible: () => void }) => (
    <div>
      <button type="button" onClick={() => onOuvrir('vaccins-arnm')}>
        Viser un tableau
      </button>
      <button type="button" onClick={onIndisponible}>
        Perdre WebGL
      </button>
    </div>
  ),
}));

import Visite from './Visite';

function afficher(chemin: string) {
  render(
    <MemoryRouter initialEntries={[chemin]}>
      <Routes>
        <Route path="/visite/:musee?" element={<Visite />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('page Visite', () => {
  beforeEach(() => {
    webgl.disponible = true;
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('hors ligne')));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('affiche la visite 3D et ouvre la fiche de l’œuvre visée', async () => {
    afficher('/visite');
    expect(screen.getByRole('heading', { level: 1, name: 'Le petit musée des réussites' })).toBeTruthy();
    expect(screen.getByText(/chargement du musée/i)).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Viser un tableau' }));
    expect(screen.getByRole('dialog', { name: 'Les vaccins à ARN messager' })).toBeTruthy();
    expect(screen.getByText(/hors ligne/)).toBeTruthy();
  });

  it('liste les œuvres de chaque salle de façon accessible', async () => {
    afficher('/visite/exemple');
    const nav = await screen.findByRole('navigation', { name: 'Œuvres de la visite' });
    expect(within(nav).getByRole('link', { name: 'Soigner' }).getAttribute('href')).toBe('/salles/soigner');
    fireEvent.click(within(nav).getByRole('button', { name: 'AlphaGo bat un champion du monde de go' }));
    expect(screen.getByRole('dialog', { name: 'AlphaGo bat un champion du monde de go' })).toBeTruthy();
  });

  it('montre les murs 2D sans WebGL', async () => {
    webgl.disponible = false;
    afficher('/visite');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Soigner' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Les ciseaux génétiques CRISPR-Cas9, 2012/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('bascule sur les murs 2D si la scène échoue', async () => {
    afficher('/visite');
    fireEvent.click(await screen.findByRole('button', { name: 'Perdre WebGL' }));
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('signale un musée inconnu', () => {
    afficher('/visite/inconnu');
    expect(screen.getByRole('heading', { level: 1, name: 'Musée introuvable' })).toBeTruthy();
  });
});
