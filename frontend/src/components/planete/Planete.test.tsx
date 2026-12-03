import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const scene = vi.hoisted(() => ({
  redimensionner: vi.fn(),
  dispose: vi.fn(),
  creer: vi.fn(),
}));

vi.mock('./creerPlanete', () => ({
  creerScenePlanete: scene.creer,
}));

import Planete from './Planete';

function simulerWebgl(disponible: boolean) {
  vi.stubGlobal('WebGLRenderingContext', disponible ? function WebGL() {} : undefined);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    (disponible ? {} : null) as never,
  );
}

describe('<Planete />', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    scene.creer.mockReset();
    scene.redimensionner.mockReset();
    scene.dispose.mockReset();
  });

  it('affiche un message de repli sans WebGL', () => {
    simulerWebgl(false);
    render(<Planete />);
    expect(screen.getByRole('alert').textContent).toMatch(/Tu peux toujours ouvrir les musées/);
    expect(scene.creer).not.toHaveBeenCalled();
  });

  it('affiche le repli si la création du rendu échoue', () => {
    simulerWebgl(true);
    scene.creer.mockImplementation(() => {
      throw new Error('contexte perdu');
    });
    render(<Planete />);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('libère la scène et affiche le repli si le contexte est perdu', () => {
    simulerWebgl(true);
    scene.creer.mockReturnValue({ redimensionner: scene.redimensionner, dispose: scene.dispose });
    render(<Planete />);
    act(() => scene.creer.mock.calls[0][1].onContextePerdu());
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(scene.dispose).toHaveBeenCalledOnce();
  });

  it('monte la scène, suit le redimensionnement et libère les ressources', () => {
    simulerWebgl(true);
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
    const faux = { redimensionner: scene.redimensionner, dispose: scene.dispose };
    scene.creer.mockReturnValue(faux);
    const onControle = vi.fn();
    const onRotationManuelle = vi.fn();
    const onMusee = vi.fn();

    const { unmount } = render(
      <Planete onControle={onControle} onRotationManuelle={onRotationManuelle} onMusee={onMusee} />,
    );
    const el = screen.getByTestId('planete');
    expect(scene.creer).toHaveBeenCalledWith(el, expect.any(Object));
    scene.creer.mock.calls[0][1].onRotationManuelle();
    expect(onRotationManuelle).toHaveBeenCalledTimes(1);
    scene.creer.mock.calls[0][1].onMusee('louvre');
    expect(onMusee).toHaveBeenCalledWith('louvre');
    expect(scene.redimensionner).toHaveBeenCalledTimes(1);
    expect(onControle).toHaveBeenLastCalledWith(faux);

    act(() => rappel([], {} as ResizeObserver));
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(scene.redimensionner).toHaveBeenCalledTimes(3);

    unmount();
    expect(onControle).toHaveBeenLastCalledWith(null);
    expect(disconnect).toHaveBeenCalled();
    expect(scene.dispose).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('resize'));
    expect(scene.redimensionner).toHaveBeenCalledTimes(3);
  });
});
