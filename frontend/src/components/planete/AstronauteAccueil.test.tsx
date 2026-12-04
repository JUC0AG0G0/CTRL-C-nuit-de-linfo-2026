import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Scene } from 'three';
import AstronauteAccueil from './AstronauteAccueil';

const rendu = vi.hoisted(() => ({
  construire: vi.fn(),
  rendre: vi.fn(),
  taille: vi.fn(),
  densite: vi.fn(),
  liberer: vi.fn(),
  perdreContexte: vi.fn(),
}));

vi.mock('three', async (importOriginal) => {
  const trois = await importOriginal<typeof import('three')>();
  class FauxRenderer {
    domElement = document.createElement('canvas');
    render = rendu.rendre;
    setSize = rendu.taille;
    setPixelRatio = rendu.densite;
    dispose = rendu.liberer;
    forceContextLoss = rendu.perdreContexte;

    constructor() {
      rendu.construire();
    }
  }
  return { ...trois, WebGLRenderer: FauxRenderer };
});

describe('<AstronauteAccueil />', () => {
  let image: FrameRequestCallback;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('WebGL2RenderingContext', class FauxContexte {});
    vi.stubGlobal('devicePixelRatio', 2);
    vi.stubGlobal('requestAnimationFrame', vi.fn((appel: FrameRequestCallback) => {
      image = appel;
      return 42;
    }));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(360);
    vi.spyOn(performance, 'now').mockReturnValue(100);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function angle() {
    const scene = rendu.rendre.mock.lastCall?.[0] as Scene;
    return scene.getObjectByName('astronaute-lunaire')!.rotation.y;
  }

  it('rend le modèle à la densité de l’écran et anime un demi-tour continu au départ', () => {
    const { container, rerender, unmount } = render(<AstronauteAccueil depart={false} />);
    expect(container.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true');
    expect(rendu.densite).toHaveBeenLastCalledWith(2);
    expect(rendu.taille).toHaveBeenLastCalledWith(360, 360, false);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    const debut = angle();

    rerender(<AstronauteAccueil depart />);
    act(() => image(470));
    expect(angle()).toBeGreaterThan(debut);
    const milieu = angle();
    act(() => image(900));
    expect(angle()).toBeGreaterThan(milieu);
    expect(angle()).toBeCloseTo(182 * Math.PI / 180);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(2);

    unmount();
    expect(cancelAnimationFrame).toHaveBeenLastCalledWith(42);
    expect(rendu.liberer).toHaveBeenCalledTimes(1);
    expect(rendu.perdreContexte).toHaveBeenCalledTimes(1);
  });

  it('continue à rendre le modèle immobile en mouvement réduit', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    render(<AstronauteAccueil depart />);
    expect(rendu.rendre).toHaveBeenCalled();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('retire le canvas et libère la scène une seule fois après une perte de contexte', () => {
    const { container, rerender, unmount } = render(<AstronauteAccueil depart={false} />);
    act(() => { container.querySelector('canvas')?.dispatchEvent(new Event('webglcontextlost')); });
    expect(container.querySelector('canvas')).toBeNull();
    rerender(<AstronauteAccueil depart />);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    unmount();
    expect(rendu.liberer).toHaveBeenCalledTimes(1);
  });

  it('laisse le visuel de repli quand WebGL est absent ou échoue', () => {
    rendu.construire.mockImplementationOnce(() => { throw new Error('WebGL indisponible'); });
    const avecErreur = render(<AstronauteAccueil depart={false} />);
    expect(avecErreur.container.querySelector('canvas')).toBeNull();
    avecErreur.unmount();

    vi.stubGlobal('WebGL2RenderingContext', undefined);
    const sansWebGL = render(<AstronauteAccueil depart={false} />);
    expect(sansWebGL.container.querySelector('canvas')).toBeNull();
    expect(rendu.construire).toHaveBeenCalledTimes(1);
  });

  it('attend de disposer d’une taille positive avant de dessiner', () => {
    const largeur = vi.mocked(Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')!.get!);
    largeur.mockReturnValueOnce(0).mockReturnValueOnce(420);
    render(<AstronauteAccueil depart={false} />);
    expect(rendu.rendre).not.toHaveBeenCalled();
    act(() => window.dispatchEvent(new Event('resize')));
    expect(rendu.taille).toHaveBeenLastCalledWith(420, 420, false);
    expect(rendu.rendre).toHaveBeenCalledTimes(1);
  });
});
