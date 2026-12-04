import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OEUVRES_METROPOLITAN } from '../musees/metropolitan/oeuvres';

// Sans WebGL dans jsdom : la scène est remplacée par un double vide (la liste et les cartels marchent seuls).
vi.mock('../musees/interieur/SceneMusee', () => ({ default: () => null }));
// La sortie précharge la planète pendant les nuages : inutile ici.
vi.mock('../musees/interieurs', async (original) => ({
  ...(await original<typeof import('../musees/interieurs')>()),
  prechargerPlanete: () => Promise.resolve(),
}));

import MuseeMetropolitan from './MuseeMetropolitan';

function EtatRetour() {
  const { state } = useLocation();
  return <p>retour vers {(state as { musee?: string } | null)?.musee}</p>;
}

describe('<MuseeMetropolitan />', () => {
  afterEach(cleanup);

  it('accueille dans le Great Hall avec les 10 œuvres du Met', () => {
    render(
      <MemoryRouter>
        <MuseeMetropolitan />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Le Met' })).toBeTruthy();
    expect(screen.getByText(/Tu es dans le Great Hall/)).toBeTruthy();
    const liste = within(screen.getByRole('navigation', { name: 'Œuvres de la salle' }));
    expect(liste.getAllByRole('button', { pressed: false })).toHaveLength(OEUVRES_METROPOLITAN.length);

    fireEvent.click(liste.getByRole('button', { name: /Supraconducteur/ }));
    const cartel = screen.getByRole('dialog', { name: /Supraconducteur/ });
    expect(within(cartel).getByText('Anticipation')).toBeTruthy();
    expect(within(cartel).getByText('2033')).toBeTruthy();
  });

  it('ramène sur la planète tournée vers le Met, après les nuages', async () => {
    render(
      <MemoryRouter initialEntries={['/musee/metropolitan']}>
        <Routes>
          <Route path="/musee/metropolitan" element={<MuseeMetropolitan />} />
          <Route path="/exploration" element={<EtatRetour />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('link', { name: /planète/ }));
    expect(screen.getByTestId('nuages').className).toContain('nuages--accumulation');
    expect(await screen.findByText('retour vers metropolitan', {}, { timeout: 3000 })).toBeTruthy();
  });
});
