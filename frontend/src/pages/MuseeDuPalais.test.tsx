import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OEUVRES_PALAIS } from '../musees/musee-du-palais/oeuvres';

// Sans WebGL dans jsdom : la scène est remplacée par un double vide (la liste et les cartels marchent seuls).
vi.mock('../musees/interieur/SceneMusee', () => ({ default: () => null }));
// La sortie précharge la planète pendant les nuages : inutile ici.
vi.mock('../musees/interieurs', async (original) => ({
  ...(await original<typeof import('../musees/interieurs')>()),
  prechargerPlanete: () => Promise.resolve(),
}));

import MuseeDuPalais from './MuseeDuPalais';

function EtatRetour() {
  const { state } = useLocation();
  return <p>retour vers {(state as { musee?: string } | null)?.musee}</p>;
}

describe('<MuseeDuPalais />', () => {
  afterEach(cleanup);

  it('accueille sous la Porte du Méridien avec les 10 œuvres du Palais', () => {
    render(
      <MemoryRouter>
        <MuseeDuPalais />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Le Musée du Palais' })).toBeTruthy();
    expect(screen.getByText(/Tu es dans la Porte du Méridien/)).toBeTruthy();
    const liste = within(screen.getByRole('navigation', { name: 'Œuvres de la salle' }));
    expect(liste.getAllByRole('button', { pressed: false })).toHaveLength(OEUVRES_PALAIS.length);

    fireEvent.click(liste.getByRole('button', { name: /Premier gratte-ciel/ }));
    const cartel = screen.getByRole('dialog', { name: /Premier gratte-ciel/ });
    expect(within(cartel).getByText('Anticipation')).toBeTruthy();
    expect(within(cartel).getByText('2045')).toBeTruthy();
  });

  it('ramène sur la planète tournée vers le Palais, après les nuages', async () => {
    render(
      <MemoryRouter initialEntries={['/musee/musee-du-palais']}>
        <Routes>
          <Route path="/musee/musee-du-palais" element={<MuseeDuPalais />} />
          <Route path="/exploration" element={<EtatRetour />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('link', { name: /planète/ }));
    expect(screen.getByTestId('nuages').className).toContain('nuages--accumulation');
    expect(await screen.findByText('retour vers musee-du-palais', {}, { timeout: 3000 })).toBeTruthy();
  });
});
