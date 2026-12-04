import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLAN_LOUVRE } from '../louvre/plan';
import type { OptionsSceneMusee } from './creerScene';

const faux = vi.hoisted(() => ({
  webgl: true,
  creer: vi.fn(),
  scene: { redimensionner: vi.fn(), dispose: vi.fn() },
}));

vi.mock('./webgl', () => ({ webglDisponible: () => faux.webgl }));
vi.mock('./creerScene', () => ({ creerSceneMusee: faux.creer }));

import SceneMusee from './SceneMusee';

describe('<SceneMusee />', () => {
  beforeEach(() => {
    faux.webgl = true;
    faux.creer.mockReset().mockReturnValue(faux.scene);
    faux.scene.redimensionner.mockReset();
    faux.scene.dispose.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('affiche un message de repli sans WebGL', () => {
    faux.webgl = false;
    render(<SceneMusee plan={PLAN_LOUVRE} />);
    expect(screen.getByRole('alert').textContent).toMatch(/WebGL/);
    expect(faux.creer).not.toHaveBeenCalled();
  });

  it('affiche le message de repli si la création échoue', () => {
    faux.creer.mockImplementation(() => {
      throw new Error('contexte perdu');
    });
    render(<SceneMusee plan={PLAN_LOUVRE} />);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('monte la scène, relaie ses rappels et la libère au démontage', () => {
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    const rappels = {
      onControle: vi.fn(),
      onOeuvre: vi.fn(),
      onArrivee: vi.fn(),
      onZone: vi.fn(),
      onAnnonce: vi.fn(),
      onFondClique: vi.fn(),
    };
    const { unmount } = render(<SceneMusee plan={PLAN_LOUVRE} {...rappels} />);
    expect(screen.getByTestId('scene-musee')).toBeTruthy();
    expect(rappels.onControle).toHaveBeenLastCalledWith(faux.scene);
    expect(faux.scene.redimensionner).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('resize'));
    expect(faux.scene.redimensionner).toHaveBeenCalledTimes(2);

    const options = faux.creer.mock.calls[0][1] as Required<OptionsSceneMusee>;
    options.onOeuvre('a');
    options.onArrivee('b');
    options.onZone('la Grande Galerie');
    options.onAnnonce('Un chat !');
    options.onFondClique();
    expect(rappels.onOeuvre).toHaveBeenCalledWith('a');
    expect(rappels.onArrivee).toHaveBeenCalledWith('b');
    expect(rappels.onZone).toHaveBeenCalledWith('la Grande Galerie');
    expect(rappels.onAnnonce).toHaveBeenCalledWith('Un chat !');
    expect(rappels.onFondClique).toHaveBeenCalled();

    unmount();
    expect(rappels.onControle).toHaveBeenLastCalledWith(null);
    expect(disconnect).toHaveBeenCalled();
    expect(faux.scene.dispose).toHaveBeenCalled();
  });
});
