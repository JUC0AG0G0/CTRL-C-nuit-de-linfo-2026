import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mouvementReduit } from './mouvementReduit';
import TransitionNuages, {
  DUREE_ACCUMULATION_MS,
  DUREE_NUAGES_MS,
  DUREE_NUAGES_REDUITE_MS,
  attentePlongeon,
  dureeAccumulation,
  dureeNuages,
} from './TransitionNuages';

describe('<TransitionNuages />', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('couvre l’écran de nuages décoratifs des deux côtés', () => {
    render(<TransitionNuages phase="entree" />);
    const rideau = screen.getByTestId('nuages');
    expect(rideau.getAttribute('aria-hidden')).toBe('true');
    expect(rideau.className).toContain('nuages--entree');
    expect(rideau.style.getPropertyValue('--duree')).toBe(`${DUREE_NUAGES_MS}ms`);
    expect(rideau.querySelectorAll('.nuages__groupe--gauche .nuage').length).toBeGreaterThan(5);
    expect(rideau.querySelector<HTMLElement>('.nuages__groupe--droite .nuage')?.style.right).not.toBe('');
  });

  it('s’écarte en phase de sortie', () => {
    render(<TransitionNuages phase="sortie" />);
    expect(screen.getByTestId('nuages').className).toContain('nuages--sortie');
  });

  it('raccourcit la transition quand les animations sont réduites', () => {
    expect(mouvementReduit()).toBe(false);
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    expect(mouvementReduit()).toBe(true);
    expect(dureeNuages()).toBe(DUREE_NUAGES_REDUITE_MS);
  });

  it('accumule les nuages un à un, puis peut rester couvert', () => {
    render(<TransitionNuages phase="accumulation" />);
    const rideau = screen.getByTestId('nuages');
    expect(rideau.className).toContain('nuages--accumulation');
    expect(rideau.style.getPropertyValue('--duree')).toBe(`${DUREE_ACCUMULATION_MS}ms`);
    const retards = [...rideau.querySelectorAll<HTMLElement>('.nuage')].map((n) => Number.parseInt(n.style.getPropertyValue('--retard'), 10));
    expect(retards[0]).toBe(0);
    cleanup();
    render(<TransitionNuages phase="accumulation" attente={500} />);
    const enAttente = screen.getByTestId('nuages');
    expect(enAttente.style.getPropertyValue('--attente')).toBe('500ms');
    expect(Number.parseInt(enAttente.querySelector<HTMLElement>('.nuage')!.style.getPropertyValue('--retard'), 10)).toBe(500);
    expect(Math.max(...retards)).toBeGreaterThan(0);
    cleanup();
    render(<TransitionNuages phase="couvert" />);
    expect(screen.getByTestId('nuages').className).toContain('nuages--couvert');
  });

  it('accumule vite quand les animations sont réduites', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    expect(dureeAccumulation()).toBe(DUREE_NUAGES_REDUITE_MS);
    expect(attentePlongeon()).toBe(0);
  });
});
