import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TransitionNuages, {
  DUREE_NUAGES_MS,
  DUREE_NUAGES_REDUITE_MS,
  dureeNuages,
  mouvementReduit,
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
});
