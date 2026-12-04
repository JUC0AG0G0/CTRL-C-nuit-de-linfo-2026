import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CasinoProvider } from '../casino/sauvegarde/CasinoContext';
import { ATTENTE_PLONGEON_MS, DUREE_ACCUMULATION_MS } from '../components/TransitionNuages';
import type { ControlePlanete } from '../components/planete/creerPlanete';
import { positionCarte } from '../components/planete/implantation';
import { MUSEES } from '../components/planete/musees';

const faux = vi.hoisted(() => ({
  controle: {
    allerVers: vi.fn(),
    tourner: vi.fn(),
    rotationAuto: vi.fn(),
    animationsActives: vi.fn(),
    revelerSurprise: vi.fn(),
    plongerVers: vi.fn(),
    emergerDe: vi.fn(),
  },
  precharger: vi.fn(() => Promise.resolve()),
}));

vi.mock('../components/planete/Planete', () => ({
  default: function FaussePlanete({ onControle }: { onControle?: (c: ControlePlanete | null) => void }) {
    useEffect(() => {
      onControle?.(faux.controle);
      return () => onControle?.(null);
    }, [onControle]);
    return <div data-testid="planete" />;
  },
}));

vi.mock('../musees/interieurs', async (original) => ({
  ...(await original<typeof import('../musees/interieurs')>()),
  prechargerInterieur: faux.precharger,
}));

import Exploration from './Exploration';

function Musee() {
  const { state } = useLocation();
  return <p>Dans le musée {JSON.stringify(state)}</p>;
}

describe('entrer dans un musée depuis la planète', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('plonge vers le musée, accumule les nuages, précharge, puis ouvre le musée', async () => {
    vi.useFakeTimers();
    render(
      <CasinoProvider>
        <MemoryRouter initialEntries={['/exploration']}>
          <Routes>
            <Route path="/exploration" element={<Exploration />} />
            <Route path="/musee/louvre" element={<Musee />} />
          </Routes>
        </MemoryRouter>
      </CasinoProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Europe/ }));
    fireEvent.click(screen.getByRole('link', { name: /Entrer dans le musée/ }));

    const louvre = MUSEES.find((m) => m.id === 'louvre')!;
    expect(faux.controle.plongerVers).toHaveBeenCalledWith(...positionCarte(louvre));
    expect(faux.precharger).toHaveBeenCalledWith('/musee/louvre');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('nuages').className).toContain('nuages--accumulation');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(ATTENTE_PLONGEON_MS + DUREE_ACCUMULATION_MS - 10);
    });
    expect(screen.queryByText(/Dans le musée/)).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(screen.getByText(/Dans le musée/).textContent).toContain('"nuages":true');
  });

  it('permet d’entrer dans le MASP depuis la fiche de l’Amérique du Sud', async () => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    render(
      <CasinoProvider>
        <MemoryRouter initialEntries={['/exploration']}>
          <Routes>
            <Route path="/exploration" element={<Exploration />} />
            <Route path="/musee/masp" element={<Musee />} />
          </Routes>
        </MemoryRouter>
      </CasinoProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Amérique du Sud/ }));
    fireEvent.click(screen.getByRole('link', { name: /Entrer dans le musée/ }));

    const masp = MUSEES.find((m) => m.id === 'masp')!;
    expect(faux.controle.plongerVers).toHaveBeenCalledWith(...positionCarte(masp));
    expect(faux.precharger).toHaveBeenCalledWith('/musee/masp');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ATTENTE_PLONGEON_MS + DUREE_ACCUMULATION_MS + 10);
    });
    expect(screen.getByText(/Dans le musée/).textContent).toContain('"nuages":true');
  });
});
