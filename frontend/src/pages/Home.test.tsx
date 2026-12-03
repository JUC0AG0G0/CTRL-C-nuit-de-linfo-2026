import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DUREE_NUAGES_MS } from '../components/TransitionNuages';
import Home from './Home';

function Destination() {
  const { state } = useLocation();
  return <p>Arrivée {JSON.stringify(state)}</p>;
}

function afficher() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/exploration" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('<Home />', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('n’affiche plus « Hello world » mais un gros bouton Explorer', () => {
    afficher();
    expect(screen.queryByText(/hello world/i)).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/musée des réussites/i);
    expect(screen.getByRole('button', { name: 'Explorer' })).toBeTruthy();
    expect(screen.queryByTestId('nuages')).toBeNull();
  });

  it('couvre l’écran de nuages puis ouvre l’exploration', () => {
    afficher();
    const bouton = screen.getByRole('button', { name: 'Explorer' });
    fireEvent.click(bouton);
    expect(screen.getByTestId('nuages').className).toContain('nuages--entree');
    expect((bouton as HTMLButtonElement).disabled).toBe(true);

    act(() => vi.advanceTimersByTime(DUREE_NUAGES_MS - 1));
    expect(screen.queryByText(/arrivée/i)).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText(/arrivée/i).textContent).toContain('"nuages":true');
  });

  it('annule le départ si la page est quittée avant la fin', () => {
    const { unmount } = afficher();
    fireEvent.click(screen.getByRole('button', { name: 'Explorer' }));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
