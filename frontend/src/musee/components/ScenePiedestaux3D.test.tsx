import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlacementObjet3D } from '../types';
import { THEME, oeuvreTest } from './test-utils';

const salle = vi.hoisted(() => ({
  creer: vi.fn(),
  redimensionner: vi.fn(),
  surligner: vi.fn(),
  dispose: vi.fn(),
}));

vi.mock('../scene3d/creerSalle3D', () => ({ creerSalle3D: salle.creer }));

import ScenePiedestaux3D from './ScenePiedestaux3D';

const OBJETS: PlacementObjet3D[] = [
  { slug: 'a', forme: 'sphere', couleur: 0xff, position: [0, 0] },
  { slug: 'fantome', forme: 'cube', couleur: 0, position: [1, 0] },
];
const OEUVRES = [oeuvreTest('a')];

function simulerWebgl(disponible: boolean) {
  vi.stubGlobal('WebGLRenderingContext', disponible ? function WebGL() {} : undefined);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue((disponible ? {} : null) as never);
}

function afficher(onOuvrir = vi.fn()) {
  return render(<ScenePiedestaux3D objets={OBJETS} oeuvres={OEUVRES} theme={THEME} onOuvrir={onOuvrir} />);
}

describe('<ScenePiedestaux3D />', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Object.values(salle).forEach((f) => f.mockReset());
  });

  it('propose la liste accessible et le repli sans WebGL', () => {
    simulerWebgl(false);
    const onOuvrir = vi.fn();
    afficher(onOuvrir);
    expect(screen.getByRole('alert').textContent).toMatch(/WebGL/);
    const liste = screen.getByRole('navigation', { name: 'Œuvres en 3D' });
    expect(liste.querySelectorAll('button')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Titre a' }));
    expect(onOuvrir).toHaveBeenCalledWith('a');
    expect(salle.creer).not.toHaveBeenCalled();
  });

  it('affiche le repli si la scène ne peut pas être créée', () => {
    simulerWebgl(true);
    salle.creer.mockImplementation(() => {
      throw new Error('contexte perdu');
    });
    afficher();
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('monte la scène, relaie les sélections et la libère', () => {
    simulerWebgl(true);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    let rappel: ResizeObserverCallback = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: ResizeObserverCallback) {
          rappel = cb;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    salle.creer.mockReturnValue({
      redimensionner: salle.redimensionner,
      surligner: salle.surligner,
      dispose: salle.dispose,
    });
    const onOuvrir = vi.fn();
    const { unmount } = afficher(onOuvrir);

    const scene = screen.getByRole('img', { name: 'Salle en 3D : Titre a sur des piédestaux' });
    expect(salle.creer).toHaveBeenCalledWith(scene, OBJETS, expect.objectContaining({ fond: THEME.fond, mouvementReduit: true }));
    salle.creer.mock.calls[0][2].onSelection('a');
    expect(onOuvrir).toHaveBeenCalledWith('a');
    rappel([], {} as ResizeObserver);
    expect(salle.redimensionner).toHaveBeenCalledTimes(2);

    const bouton = screen.getByRole('button', { name: 'Titre a' });
    fireEvent.focus(bouton);
    fireEvent.mouseEnter(bouton);
    expect(salle.surligner).toHaveBeenCalledWith('a');
    fireEvent.blur(bouton);
    fireEvent.mouseLeave(bouton);
    expect(salle.surligner).toHaveBeenLastCalledWith(null);

    unmount();
    expect(disconnect).toHaveBeenCalled();
    expect(salle.dispose).toHaveBeenCalledTimes(1);
  });

  it('fonctionne sans ResizeObserver ni matchMedia', () => {
    simulerWebgl(true);
    vi.stubGlobal('ResizeObserver', undefined);
    vi.stubGlobal('matchMedia', undefined);
    salle.creer.mockReturnValue({ redimensionner: vi.fn(), surligner: vi.fn(), dispose: vi.fn() });
    afficher();
    expect(salle.creer.mock.calls[0][2].mouvementReduit).toBe(false);
  });
});
