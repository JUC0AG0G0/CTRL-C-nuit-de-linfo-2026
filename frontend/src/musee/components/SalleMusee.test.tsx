import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { explorerLUnivers } from '../salles/explorer-l-univers';
import SalleMusee from './SalleMusee';

vi.mock('./ScenePiedestaux3D', () => ({
  default: ({ onOuvrir }: { onOuvrir: (slug: string) => void }) => (
    <button type="button" onClick={() => onOuvrir('boson-de-higgs')}>
      Objet 3D
    </button>
  ),
}));

const { salle, oeuvres } = explorerLUnivers;

describe('<SalleMusee />', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('affiche le mur et ouvre puis ferme la fiche', () => {
    render(<SalleMusee config={explorerLUnivers} salle={salle} oeuvres={oeuvres} />);
    expect(screen.getByRole('heading', { level: 1, name: "Explorer l'Univers" })).toBeTruthy();
    expect(screen.queryByText(/hors ligne/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Première image d'un trou noir, 2019, œuvre rare/ }));
    const fiche = screen.getByRole('dialog', { name: "Première image d'un trou noir" });
    expect(fiche.textContent).toMatch(/Event Horizon Telescope/);
    fireEvent.keyDown(fiche, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('charge la vue 3D à la demande', async () => {
    render(<SalleMusee config={explorerLUnivers} salle={salle} oeuvres={oeuvres} source="local" />);
    expect(screen.getByText(/hors ligne/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Œuvres en 3D' }));
    expect(screen.getByRole('region', { name: 'Œuvres en 3D' })).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Objet 3D' }));
    expect(screen.getByRole('dialog', { name: 'Découverte du boson de Higgs' })).toBeTruthy();
  });

  it('reste sur le mur pour une salle sans œuvre 3D', () => {
    render(
      <SalleMusee config={{ ...explorerLUnivers, objets3D: [] }} salle={salle} oeuvres={oeuvres} vueInitiale="3d" />,
    );
    expect(screen.queryByRole('button', { name: 'Œuvres en 3D' })).toBeNull();
    expect(screen.getByRole('region', { name: 'Mur des œuvres' })).toBeTruthy();
  });
});
