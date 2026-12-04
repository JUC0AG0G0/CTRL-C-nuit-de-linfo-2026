import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DUREE_DEPART_MS, DUREE_REDUITE_MS } from '../components/TransitionVitesse';
import { introDejaVue } from '../intro';
import Home from './Home';

function Destination() {
  const { state } = useLocation();
  const navigation = useNavigationType();
  return <p>Arrivée {navigation} {JSON.stringify(state)}</p>;
}

// « / » montre l'intro, puis la planète une fois l'intro finie.
function PageAccueil() {
  const { state } = useLocation();
  return state ? <Destination /> : <Home />;
}

function afficher() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<PageAccueil />} />
        <Route path="/connexion" element={<h1>Connexion</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('<Home />', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('affiche l’astronaute à l’accueil sans bouton de départ', () => {
    afficher();
    expect(screen.getByRole('img', { name: /un astronaute flotte/i })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/musée des réussites/i);
    expect(screen.queryByRole('button', { name: 'Explorer' })).toBeNull();
    expect(screen.queryByTestId('transition-vitesse')).toBeNull();
  });

  it('lance le saut automatiquement après deux secondes et demie', () => {
    afficher();
    act(() => vi.advanceTimersByTime(2499));
    expect(screen.queryByTestId('transition-vitesse')).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId('transition-vitesse').className).toContain('vitesse--depart');

    act(() => vi.advanceTimersByTime(DUREE_DEPART_MS - 1));
    expect(screen.queryByText(/arrivée/i)).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('Arrivée REPLACE {"arriveeVitesse":true}')).toBeTruthy();
    expect(introDejaVue()).toBe(true);
  });

  it('conserve le délai d’accueil puis rejoint rapidement l’exploration en mouvement réduit', () => {
    const preference = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal('matchMedia', preference);
    afficher();
    act(() => vi.advanceTimersByTime(2500));
    expect(preference).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');

    act(() => vi.advanceTimersByTime(DUREE_REDUITE_MS));
    expect(screen.getByText(/arrivée/i)).toBeTruthy();
  });

  it('annule le départ si le visiteur ouvre son profil pendant le délai d’accueil', () => {
    afficher();
    fireEvent.click(screen.getByRole('link', { name: 'Mon profil' }));
    act(() => vi.advanceTimersByTime(2500 + DUREE_DEPART_MS));
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeTruthy();
  });

  it('annule la navigation si la page est quittée pendant le saut', () => {
    const { unmount } = afficher();
    act(() => vi.advanceTimersByTime(2500));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
