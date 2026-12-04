import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TransitionVitesse, {
  DUREE_ARRIVEE_MS,
  DUREE_DEPART_MS,
  DUREE_REDUITE_MS,
  dureeTransition,
} from './TransitionVitesse';

describe('<TransitionVitesse />', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('fait filer les étoiles au départ', () => {
    render(<TransitionVitesse phase="depart" />);
    const transition = screen.getByTestId('transition-vitesse');
    expect(transition.getAttribute('aria-hidden')).toBe('true');
    expect(transition.style.getPropertyValue('--duree')).toBe(`${DUREE_DEPART_MS}ms`);
    expect(transition.style.getPropertyValue('--amorce-vitesse')).toBe('480ms');
    const rayons = transition.querySelectorAll<HTMLElement>('.vitesse__rayon');
    expect(rayons.length).toBeGreaterThan(30);
    expect(rayons[0].style.transform).not.toBe(rayons[1].style.transform);
  });

  it('dévoile l’exploration après le saut', () => {
    render(<TransitionVitesse phase="arrivee" />);
    const transition = screen.getByTestId('transition-vitesse');
    expect(transition.classList.contains('vitesse--arrivee')).toBe(true);
    expect(transition.style.getPropertyValue('--duree')).toBe(`${DUREE_ARRIVEE_MS}ms`);
    expect(transition.querySelector('.vitesse__rayon')).toBeNull();
  });

  it('raccourcit les deux phases en mouvement réduit', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    expect(dureeTransition('depart')).toBe(DUREE_REDUITE_MS);
    expect(dureeTransition('arrivee')).toBe(DUREE_REDUITE_MS);
  });
});
