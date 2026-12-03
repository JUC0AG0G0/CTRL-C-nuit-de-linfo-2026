import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { explorerLUnivers } from '../salles/explorer-l-univers';
import AideCommandes from './AideCommandes';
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

  it('liste les commandes et lance la visite', () => {
    const onCommencer = vi.fn();
    const { rerender } = render(<AideCommandes onCommencer={onCommencer} />);
    expect(screen.getByText('Flèches ou ZQSD')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Commencer la visite' }));
    expect(onCommencer).toHaveBeenCalled();
    rerender(<AideCommandes onCommencer={onCommencer} dejaCommencee />);
    expect(screen.getByRole('button', { name: 'Reprendre la visite' })).toBeTruthy();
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
    const faux = { ...visite };
    visite.creer.mockReturnValue(faux);
    visite.touche.mockImplementation((code: string) => code.startsWith('Arrow'));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    Object.values(visite).forEach((f) => f.mockReset());
  });

  function afficher(props = {}) {
    const onOuvrir = vi.fn();
    const rendu = render(<VisiteMusee3D plan={plan} titre="Musée test" onOuvrir={onOuvrir} {...props} />);
    const zone = screen.getByRole('application');
    const options = visite.creer.mock.calls[0]?.[2];
    return { ...rendu, onOuvrir, zone, options };
  }

  it('monte la scène et la libère au démontage', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect = disconnect;
      },
    );
    const { unmount, zone, options } = afficher();
    expect(visite.creer).toHaveBeenCalledWith(zone, plan, expect.objectContaining({ mouvementReduit: true }));
    expect(visite.redimensionner).toHaveBeenCalled();
    unmount();
    expect(disconnect).toHaveBeenCalled();
    expect(visite.dispose).toHaveBeenCalled();
    expect(options).toBeDefined();
  });

  it('signale une scène impossible à créer', () => {
    visite.creer.mockImplementation(() => {
      throw new Error('pas de WebGL');
    });
    const onIndisponible = vi.fn();
    afficher({ onIndisponible });
    expect(onIndisponible).toHaveBeenCalled();
  });

  it('capture la souris au départ, puis ouvre l’œuvre visée au clic', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { zone, onOuvrir, options } = afficher();
    fireEvent.click(screen.getByRole('button', { name: 'Commencer la visite' }));
    expect(document.activeElement).toBe(zone);
    expect(zone.requestPointerLock).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /visite/ })).toBeNull();

    act(() => options.onPiece('explorer-l-univers'));
    expect(screen.getByText("Explorer l'Univers")).toBeTruthy();
    fireEvent.mouseMove(zone, { movementX: 5, movementY: 2 });
    expect(visite.regarder).toHaveBeenCalled();

    fireEvent.click(zone);
    expect(onOuvrir).not.toHaveBeenCalled();
    act(() => options.onCible(TABLEAU.slug));
    expect(screen.getByText(TABLEAU.titre)).toBeTruthy();
    fireEvent.click(zone);
    expect(onOuvrir).toHaveBeenCalledWith(TABLEAU.slug);
    expect(document.exitPointerLock).toHaveBeenCalled();
    expect(visite.relacher).toHaveBeenCalled();
    // Souris libérée : l'aide revient.
    expect(screen.getByRole('button', { name: 'Reprendre la visite' })).toBeTruthy();
  });

  it('sans capture, vise sous le pointeur et ignore les glissements', () => {
    const { zone, onOuvrir } = afficher();
    zone.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect;
    visite.viser.mockReturnValueOnce('webb');
    fireEvent.mouseDown(zone, { clientX: 100, clientY: 50 });
    fireEvent.click(zone, { clientX: 100, clientY: 50 });
    expect(visite.viser).toHaveBeenCalledWith(0, 0);
    expect(onOuvrir).toHaveBeenCalledWith('webb');

    fireEvent.mouseMove(zone, { buttons: 0 });
    expect(visite.regarder).not.toHaveBeenCalled();
    fireEvent.mouseMove(zone, { buttons: 1 });
    expect(visite.regarder).toHaveBeenCalled();
    fireEvent.mouseDown(zone, { clientX: 0, clientY: 0 });
    fireEvent.click(zone, { clientX: 50, clientY: 0 });
    expect(visite.viser).toHaveBeenCalledTimes(1);

    // Clic dans le vide : la visite commence.
    visite.viser.mockReturnValueOnce(null);
    fireEvent.click(zone, { clientX: 10, clientY: 10 });
    expect(zone.requestPointerLock).toHaveBeenCalled();
  });

  it('ne vise pas si la zone n’a pas de taille', () => {
    const { zone } = afficher();
    zone.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 }) as DOMRect;
    fireEvent.click(zone);
    expect(visite.viser).not.toHaveBeenCalled();
  });

  it('transmet les touches de déplacement et ouvre la fiche avec Entrée', () => {
    const { zone, onOuvrir, options } = afficher();
    const haut = fireEvent.keyDown(zone, { key: 'ArrowUp', code: 'ArrowUp' });
    expect(haut).toBe(false);
    expect(visite.touche).toHaveBeenCalledWith('ArrowUp', true);
    expect(fireEvent.keyDown(zone, { key: 'p', code: 'KeyP' })).toBe(true);
    fireEvent.keyUp(zone, { key: 'ArrowUp', code: 'ArrowUp' });
    expect(visite.touche).toHaveBeenCalledWith('ArrowUp', false);

    fireEvent.keyDown(zone, { key: 'Enter', code: 'Enter' });
    expect(onOuvrir).not.toHaveBeenCalled();
    act(() => options.onCible(TABLEAU.slug));
    fireEvent.keyDown(zone, { key: 'Enter', code: 'Enter' });
    expect(onOuvrir).toHaveBeenCalledWith(TABLEAU.slug);
    expect(document.exitPointerLock).not.toHaveBeenCalled();

    fireEvent.blur(zone);
    expect(visite.relacher).toHaveBeenCalledTimes(2);
  });

  it('fonctionne sans Pointer Lock', () => {
    // @ts-expect-error : navigateur sans Pointer Lock
    HTMLElement.prototype.requestPointerLock = undefined;
    afficher();
    fireEvent.click(screen.getByRole('button', { name: 'Commencer la visite' }));
    expect(screen.queryByRole('button', { name: /visite/ })).toBeNull();
  });

  it('affiche le slug si le titre est inconnu', () => {
    const { options } = afficher();
    act(() => options.onCible('inconnue'));
    expect(screen.getByText('inconnue')).toBeTruthy();
  });
});
