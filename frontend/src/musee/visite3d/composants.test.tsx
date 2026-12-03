import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { explorerLUnivers } from '../salles/explorer-l-univers';
import AideCommandes from './AideCommandes';
import { basculerPleinEcran, entreeReservee, toucheIgnoree } from './clavier';
import { construirePlan } from './plan';
import Viseur from './Viseur';

const visite = vi.hoisted(() => ({
  creer: vi.fn(),
  redimensionner: vi.fn(),
  touche: vi.fn(),
  relacher: vi.fn(),
  regarder: vi.fn(),
  viser: vi.fn(),
  dispose: vi.fn(),
}));

vi.mock('./creerVisite3D', () => ({ creerVisite3D: visite.creer }));

import VisiteMusee3D from './VisiteMusee3D';

const plan = construirePlan([{ config: explorerLUnivers, oeuvres: explorerLUnivers.oeuvres }]);
const TABLEAU = plan.tableaux[0];

describe('outils clavier', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('ignore les champs de saisie et la fiche', () => {
    document.body.innerHTML =
      '<input id="i"><div role="dialog"><button id="d">x</button></div><div id="z"></div><p id="e" contenteditable="true"></p>';
    expect(toucheIgnoree(document.getElementById('i'))).toBe(true);
    expect(toucheIgnoree(document.getElementById('d'))).toBe(true);
    expect(toucheIgnoree(document.getElementById('z'))).toBe(false);
    expect(toucheIgnoree(window)).toBe(false);
    expect(toucheIgnoree(null)).toBe(false);
  });

  it('laisse Entrée aux boutons et aux liens', () => {
    document.body.innerHTML = '<button id="b"><span id="s">x</span></button><a id="a" href="/">l</a><div id="z"></div>';
    expect(entreeReservee(document.getElementById('s'))).toBe(true);
    expect(entreeReservee(document.getElementById('a'))).toBe(true);
    expect(entreeReservee(document.getElementById('z'))).toBe(false);
    expect(entreeReservee(window)).toBe(false);
  });

  it('bascule le plein écran du navigateur', () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    const exitFullscreen = vi.fn().mockRejectedValue(new Error('refus'));
    const doc = { fullscreenElement: null, documentElement: { requestFullscreen }, exitFullscreen } as unknown as Document;
    basculerPleinEcran(doc);
    expect(requestFullscreen).toHaveBeenCalled();
    basculerPleinEcran({ ...doc, fullscreenElement: {} } as unknown as Document);
    expect(exitFullscreen).toHaveBeenCalled();
    expect(() => basculerPleinEcran({ fullscreenElement: null, documentElement: {} } as unknown as Document)).not.toThrow();
  });
});

describe('<Viseur />', () => {
  afterEach(cleanup);

  it('affiche la salle et l’œuvre visée', () => {
    const { rerender } = render(<Viseur cible={null} salle="Salle A" />);
    expect(screen.getByText('Salle A')).toBeTruthy();
    expect(screen.getByTestId('reticule').className).toMatch('border-white');
    rerender(<Viseur cible="Tableau" />);
    expect(screen.getByText('Tableau')).toBeTruthy();
    expect(screen.queryByText('Salle A')).toBeNull();
    expect(screen.getByTestId('reticule').className).toMatch('amber');
  });
});

describe('<AideCommandes />', () => {
  afterEach(cleanup);

  it('se masque, se rouvre et propose de capturer la souris', () => {
    const onBasculer = vi.fn();
    const onCapturerSouris = vi.fn();
    const parent = vi.fn();
    const { rerender } = render(
      <div onClick={parent} onMouseDown={parent}>
        <AideCommandes ouverte onBasculer={onBasculer} souris={false} onCapturerSouris={onCapturerSouris} />
      </div>,
    );
    expect(screen.getByText('Flèches / ZQSD')).toBeTruthy();
    fireEvent.mouseDown(screen.getByRole('region', { name: 'Commandes de la visite' }));
    fireEvent.click(screen.getByRole('button', { name: 'Capturer la souris' }));
    expect(onCapturerSouris).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Masquer' }));
    expect(onBasculer).toHaveBeenCalledTimes(1);

    rerender(
      <div onClick={parent} onMouseDown={parent}>
        <AideCommandes ouverte={false} onBasculer={onBasculer} souris onCapturerSouris={onCapturerSouris} />
      </div>,
    );
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Aide' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    expect(onBasculer).toHaveBeenCalledTimes(2);
    expect(parent).not.toHaveBeenCalled();
    rerender(<AideCommandes ouverte onBasculer={onBasculer} souris onCapturerSouris={onCapturerSouris} />);
    expect(screen.getByRole('button', { name: 'Souris capturée (Échap)' })).toBeTruthy();
  });
});

describe('<VisiteMusee3D />', () => {
  let verrou: Element | null = null;

  beforeEach(() => {
    verrou = null;
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => verrou });
    document.exitPointerLock = vi.fn(() => {
      verrou = null;
      document.dispatchEvent(new Event('pointerlockchange'));
    });
    HTMLElement.prototype.requestPointerLock = vi.fn(function (this: HTMLElement) {
      verrou = this;
      document.dispatchEvent(new Event('pointerlockchange'));
      return Promise.resolve();
    });
    visite.creer.mockReturnValue({ ...visite });
    visite.touche.mockImplementation((code: string) => code.startsWith('Arrow') || code === 'KeyW');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    Object.values(visite).forEach((f) => f.mockReset());
    document.body.innerHTML = '';
  });

  function afficher(props = {}) {
    const onOuvrir = vi.fn();
    const rendu = render(<VisiteMusee3D plan={plan} titre="Musée test" onOuvrir={onOuvrir} {...props} />);
    const zone = screen.getByRole('application');
    const options = visite.creer.mock.calls[0]?.[2];
    return { ...rendu, onOuvrir, zone, options };
  }

  it('monte la scène, suit la taille de la fenêtre et libère tout', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect = disconnect;
      },
    );
    const { unmount, zone } = afficher();
    expect(visite.creer).toHaveBeenCalledWith(zone, plan, expect.objectContaining({ mouvementReduit: true }));
    window.dispatchEvent(new Event('resize'));
    expect(visite.redimensionner).toHaveBeenCalledTimes(2);
    unmount();
    expect(disconnect).toHaveBeenCalled();
    expect(visite.dispose).toHaveBeenCalled();
    window.dispatchEvent(new Event('resize'));
    expect(visite.redimensionner).toHaveBeenCalledTimes(2);
  });

  it('signale une scène impossible à créer', () => {
    visite.creer.mockImplementation(() => {
      throw new Error('pas de WebGL');
    });
    const onIndisponible = vi.fn();
    afficher({ onIndisponible });
    expect(onIndisponible).toHaveBeenCalled();
  });

  it('se déplace au clavier dès l’arrivée, sans clic', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { zone } = afficher();
    expect(document.activeElement).toBe(zone);
    expect(fireEvent.keyDown(document.body, { key: 'ArrowUp', code: 'ArrowUp' })).toBe(false);
    expect(visite.touche).toHaveBeenCalledWith('ArrowUp', true);
    fireEvent.keyUp(window, { key: 'ArrowUp', code: 'ArrowUp' });
    expect(visite.touche).toHaveBeenCalledWith('ArrowUp', false);
    expect(fireEvent.keyDown(window, { key: 'p', code: 'KeyP' })).toBe(true);
    fireEvent.keyDown(window, { key: 'z', code: 'KeyW', ctrlKey: true });
    expect(visite.touche).not.toHaveBeenCalledWith('KeyW', true);

    const champ = document.createElement('input');
    document.body.append(champ);
    fireEvent.keyDown(champ, { key: 'z', code: 'KeyW' });
    expect(visite.touche).not.toHaveBeenCalledWith('KeyW', true);

    window.dispatchEvent(new Event('blur'));
    expect(visite.relacher).toHaveBeenCalled();
  });

  it('F bascule le plein écran', () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    document.documentElement.requestFullscreen = requestFullscreen;
    afficher();
    fireEvent.keyDown(window, { key: 'f', code: 'KeyF' });
    fireEvent.keyDown(window, { key: 'f', code: 'KeyF', repeat: true });
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('Entrée ouvre l’œuvre visée, sauf sur un bouton', () => {
    const { onOuvrir, options } = afficher();
    fireEvent.keyDown(window, { key: 'Enter', code: 'Enter' });
    expect(onOuvrir).not.toHaveBeenCalled();
    act(() => options.onCible(TABLEAU.slug));
    expect(screen.getByText(TABLEAU.titre)).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Masquer' }), { key: 'Enter', code: 'Enter' });
    expect(onOuvrir).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Enter', code: 'Enter' });
    expect(onOuvrir).toHaveBeenCalledWith(TABLEAU.slug);
    expect(visite.relacher).toHaveBeenCalled();
  });

  it('se met en pause pendant la fiche puis reprend aussitôt', () => {
    const onOuvrir = vi.fn();
    const { rerender, zone } = afficher();
    rerender(<VisiteMusee3D plan={plan} titre="Musée test" onOuvrir={onOuvrir} pause />);
    expect(visite.relacher).toHaveBeenCalled();
    zone.blur();
    fireEvent.keyDown(window, { key: 'ArrowUp', code: 'ArrowUp' });
    expect(visite.touche).not.toHaveBeenCalled();
    rerender(<VisiteMusee3D plan={plan} titre="Musée test" onOuvrir={onOuvrir} pause={false} />);
    expect(document.activeElement).toBe(zone);
    fireEvent.keyDown(window, { key: 'ArrowUp', code: 'ArrowUp' });
    expect(visite.touche).toHaveBeenCalledWith('ArrowUp', true);
  });

  it('regarde en glissant et ouvre l’œuvre cliquée', () => {
    const { zone, onOuvrir, options } = afficher();
    zone.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect;
    act(() => options.onPiece('explorer-l-univers'));
    expect(screen.getByText("Explorer l'Univers")).toBeTruthy();

    fireEvent.mouseMove(zone, { buttons: 0 });
    expect(visite.regarder).not.toHaveBeenCalled();
    fireEvent.mouseMove(zone, { buttons: 1 });
    expect(visite.regarder).toHaveBeenCalled();

    // Un glissement n'est pas un clic.
    fireEvent.mouseDown(zone, { clientX: 0, clientY: 0 });
    fireEvent.click(zone, { clientX: 50, clientY: 0 });
    expect(visite.viser).not.toHaveBeenCalled();

    visite.viser.mockReturnValueOnce('webb').mockReturnValueOnce(null);
    fireEvent.mouseDown(zone, { clientX: 100, clientY: 50 });
    fireEvent.click(zone, { clientX: 100, clientY: 50 });
    expect(visite.viser).toHaveBeenCalledWith(0, 0);
    expect(onOuvrir).toHaveBeenCalledWith('webb');
    fireEvent.click(zone, { clientX: 10, clientY: 10 });
    expect(onOuvrir).toHaveBeenCalledTimes(1);

    zone.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 }) as DOMRect;
    fireEvent.click(zone);
    expect(visite.viser).toHaveBeenCalledTimes(2);
  });

  it('en option, capture la souris : le regard suit et le clic ouvre la cible', () => {
    const { zone, onOuvrir, options } = afficher();
    fireEvent.click(screen.getByRole('button', { name: 'Capturer la souris' }));
    expect(zone.requestPointerLock).toHaveBeenCalled();
    fireEvent.mouseMove(zone, { buttons: 0, movementX: 3 });
    expect(visite.regarder).toHaveBeenCalled();
    fireEvent.click(zone);
    expect(onOuvrir).not.toHaveBeenCalled();
    act(() => options.onCible(TABLEAU.slug));
    fireEvent.click(zone);
    expect(onOuvrir).toHaveBeenCalledWith(TABLEAU.slug);
    expect(document.exitPointerLock).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Capturer la souris' }));
    fireEvent.click(screen.getByRole('button', { name: 'Souris capturée (Échap)' }));
    expect(document.exitPointerLock).toHaveBeenCalledTimes(2);
  });

  it('masque et rouvre l’aide', () => {
    afficher();
    fireEvent.click(screen.getByRole('button', { name: 'Masquer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    expect(screen.getByRole('region', { name: 'Commandes de la visite' })).toBeTruthy();
  });

  it('fonctionne sans Pointer Lock et affiche le slug d’une œuvre sans titre', () => {
    // @ts-expect-error : navigateur sans Pointer Lock
    HTMLElement.prototype.requestPointerLock = undefined;
    const { options } = afficher();
    fireEvent.click(screen.getByRole('button', { name: 'Capturer la souris' }));
    act(() => options.onCible('inconnue'));
    expect(screen.getByText('inconnue')).toBeTruthy();
  });
});
