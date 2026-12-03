import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const webgl = vi.hoisted(() => ({ disponible: true }));

vi.mock('../webgl', () => ({ webglDisponible: () => webgl.disponible }));
vi.mock('../musee/visite3d/VisiteMusee3D', () => ({
  default: ({ onOuvrir, onIndisponible, pause }: { onOuvrir: (s: string) => void; onIndisponible: () => void; pause: boolean }) => (
    <div data-testid="scene" data-pause={String(pause)}>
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

  it('occupe tout l’écran et met la visite en pause pendant la fiche', async () => {
    afficher('/visite');
    expect(screen.getByText(/chargement du musée/i)).toBeTruthy();
    const scene = await screen.findByTestId('scene');
    expect(screen.getByRole('heading', { level: 1, name: 'Le petit musée des réussites' })).toBeTruthy();
    expect(document.body.style.overflow).toBe('hidden');
    expect(scene.dataset.pause).toBe('false');
    fireEvent.click(await screen.findByRole('button', { name: 'Viser un tableau' }));
    expect(screen.getByRole('dialog', { name: 'Les vaccins à ARN messager' })).toBeTruthy();
    expect(screen.getByTestId('scene').dataset.pause).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.getByTestId('scene').dataset.pause).toBe('false');
    expect(screen.getByText(/hors ligne/)).toBeTruthy();
    cleanup();
    expect(document.body.style.overflow).toBe('');
  });

  it('ouvre la liste des œuvres en panneau superposé', async () => {
    afficher('/visite/exemple');
    const bouton = await screen.findByRole('button', { name: 'Œuvres' });
    expect(screen.queryByRole('navigation')).toBeNull();
    fireEvent.click(bouton);
    expect(bouton.getAttribute('aria-expanded')).toBe('true');
    const nav = screen.getByRole('navigation', { name: 'Œuvres de la visite' });
    expect(within(nav).getByRole('link', { name: 'Soigner' }).getAttribute('href')).toBe('/salles/soigner');
    fireEvent.click(within(nav).getByRole('button', { name: 'AlphaGo bat un champion du monde de go' }));
    expect(screen.getByRole('dialog', { name: 'AlphaGo bat un champion du monde de go' })).toBeTruthy();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('propose le plein écran du navigateur et un lien pour quitter', async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    document.documentElement.requestFullscreen = requestFullscreen;
    afficher('/visite');
    fireEvent.click(await screen.findByRole('button', { name: 'Plein écran (F)' }));
    expect(requestFullscreen).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Quitter' }).getAttribute('href')).toBe('/');
  });

  it('montre les murs 2D et la liste sans WebGL', async () => {
    webgl.disponible = false;
    afficher('/visite');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(document.body.style.overflow).toBe('');
    expect(screen.getByRole('region', { name: 'Soigner' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Œuvres de la visite' })).toBeTruthy();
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
