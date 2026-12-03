import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DUREE_NUAGES_MS } from '../components/TransitionNuages';
import { CONTINENTS, centreContinent } from '../components/planete/continents';
import type { ControlePlanete } from '../components/planete/creerPlanete';

const faux = vi.hoisted(() => ({
  disponible: true,
  controle: { allerVers: vi.fn(), tourner: vi.fn(), rotationAuto: vi.fn() },
}));

// La vraie planète a besoin de WebGL : on la remplace par un double qui fournit ses commandes
// et un bouton pour simuler une rotation à la main.
vi.mock('../components/planete/Planete', () => ({
  default: function FaussePlanete({
    onControle,
    onRotationManuelle,
  }: {
    onControle?: (c: ControlePlanete | null) => void;
    onRotationManuelle?: () => void;
  }) {
    useEffect(() => {
      if (faux.disponible) onControle?.(faux.controle);
      return () => onControle?.(null);
    }, [onControle]);
    return (
      <button type="button" data-testid="planete" onClick={onRotationManuelle}>
        planète
      </button>
    );
  },
}));

import Exploration from './Exploration';

function afficher(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/exploration', state }]}>
      <Exploration />
    </MemoryRouter>,
  );
}

const barreContinents = () => within(screen.getByRole('navigation', { name: 'Continents' }));
const texteHaut = () => screen.getByTestId('texte-haut');

describe('<Exploration />', () => {
  beforeEach(() => {
    faux.disponible = true;
    Object.values(faux.controle).forEach((f) => f.mockReset());
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('affiche la planète plein écran, un titre et la liste des continents, sans pad de déplacement', () => {
    afficher();
    expect(screen.getByRole('heading', { level: 1, name: 'Exploration' })).toBeTruthy();
    expect(screen.getByTestId('planete')).toBeTruthy();
    expect(barreContinents().getAllByRole('button', { pressed: false })).toHaveLength(CONTINENTS.length);
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryByRole('button', { name: /^aller |rotation auto/i })).toBeNull();
    expect(screen.getByRole('link', { name: /accueil/i }).getAttribute('href')).toBe('/');
    expect(screen.queryByTestId('nuages')).toBeNull();
  });

  it('fait tourner la planète vers le continent choisi', () => {
    afficher();
    const europe = CONTINENTS.find((c) => c.id === 'europe')!;
    const bouton = barreContinents().getByRole('button', { name: 'Europe' });
    fireEvent.click(bouton);
    expect(faux.controle.allerVers).toHaveBeenCalledWith(...centreContinent(europe));
    expect(bouton.getAttribute('aria-pressed')).toBe('true');
  });

  it('rabat la liste des continents puis la ressort', () => {
    afficher();
    const bascule = screen.getByRole('button', { name: 'Masquer les continents' });
    const liste = document.getElementById('liste-continents')!;
    expect(bascule.getAttribute('aria-expanded')).toBe('true');
    expect(bascule.getAttribute('aria-controls')).toBe('liste-continents');
    expect(liste.hasAttribute('inert')).toBe(false);

    fireEvent.click(bascule);
    expect(bascule.getAttribute('aria-expanded')).toBe('false');
    expect(bascule.getAttribute('aria-label')).toBe('Afficher les continents');
    expect(liste.hasAttribute('inert')).toBe(true);

    fireEvent.click(bascule);
    expect(bascule.getAttribute('aria-expanded')).toBe('true');
    expect(liste.hasAttribute('inert')).toBe(false);
  });

  it('efface le texte du haut quand on fait tourner la planète', () => {
    afficher();
    expect(texteHaut().className).toContain('opacity-100');
    fireEvent.click(screen.getByTestId('planete'));
    expect(texteHaut().className).toContain('opacity-0');
    // Le titre reste dans la page pour les lecteurs d'écran.
    expect(screen.getByRole('heading', { level: 1, name: 'Exploration' })).toBeTruthy();
  });

  it('efface aussi le texte quand on choisit un continent', () => {
    afficher();
    fireEvent.click(barreContinents().getByRole('button', { name: 'Asie' }));
    expect(texteHaut().className).toContain('opacity-0');
  });

  it('désactive les continents tant que la planète n’est pas prête', () => {
    faux.disponible = false;
    afficher();
    for (const c of CONTINENTS) {
      expect((barreContinents().getByRole('button', { name: c.nom }) as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it('écarte les nuages en arrivant depuis l’accueil', () => {
    vi.useFakeTimers();
    afficher({ nuages: true });
    expect(screen.getByTestId('nuages').className).toContain('nuages--sortie');
    act(() => vi.advanceTimersByTime(DUREE_NUAGES_MS));
    expect(screen.queryByTestId('nuages')).toBeNull();
  });
});
