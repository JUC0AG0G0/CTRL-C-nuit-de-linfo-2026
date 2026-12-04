import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CasinoProvider } from '../casino/sauvegarde/CasinoContext';
import { DUREE_NUAGES_MS } from '../components/TransitionNuages';
import { DUREE_ARRIVEE_MS } from '../components/TransitionVitesse';
import { CONTINENTS } from '../components/planete/continents';
import { positionCarte } from '../components/planete/implantation';
import { MUSEES } from '../components/planete/musees';
import { DELAI_VEILLE_MS } from '../components/planete/useVeille';
import type { ControlePlanete } from '../components/planete/creerPlanete';

const faux = vi.hoisted(() => ({
  disponible: true,
  controle: {
    allerVers: vi.fn(),
    tourner: vi.fn(),
    rotationAuto: vi.fn(),
    animationsActives: vi.fn(),
    revelerSurprise: vi.fn(),
    plongerVers: vi.fn(),
    emergerDe: vi.fn(),
  },
}));

// La vraie planète a besoin de WebGL : on la remplace par un double qui fournit ses commandes
// et un bouton pour simuler une rotation à la main.
vi.mock('../components/planete/Planete', () => ({
  default: function FaussePlanete({
    onControle,
    onRotationManuelle,
    onMusee,
    onSurprise,
  }: {
    onControle?: (c: ControlePlanete | null) => void;
    onRotationManuelle?: () => void;
    onMusee?: (id: string) => void;
    onSurprise?: (id: 'kraken' | 'baleine', ou: [number, number]) => void;
  }) {
    useEffect(() => {
      if (faux.disponible) onControle?.(faux.controle);
      return () => onControle?.(null);
    }, [onControle]);
    return (
      <div data-testid="planete">
        <button type="button" onClick={onRotationManuelle}>
          tourner
        </button>
        <button type="button" onClick={() => onMusee?.('masp')}>
          clic MASP
        </button>
        <button type="button" onClick={() => onMusee?.('inconnu')}>
          clic vide
        </button>
        <button type="button" onClick={() => onSurprise?.('kraken', [-150, 4])}>
          clic Pacifique
        </button>
        <button type="button" onClick={() => onSurprise?.('baleine', [-30, 40])}>
          clic Atlantique
        </button>
      </div>
    );
  },
}));

import Exploration, { ATTENTE_MAX_RETOUR } from './Exploration';

function afficher(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/', state }]}>
      <CasinoProvider>
        <Exploration />
      </CasinoProvider>
    </MemoryRouter>,
  );
}

const barreContinents = () => within(screen.getByRole('navigation', { name: 'Continents' }));
const texteHaut = () => screen.getByTestId('texte-haut');

describe('<Exploration />', () => {
  beforeEach(() => {
    faux.disponible = true;
    localStorage.clear();
    Object.values(faux.controle).forEach((f) => f.mockReset());
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('affiche la planète plein écran, un titre et la liste des continents, sans pad de déplacement', () => {
    afficher();
    expect(screen.getByRole('heading', { level: 1, name: 'Le tour du monde' })).toBeTruthy();
    expect(screen.getByTestId('planete')).toBeTruthy();
    expect(barreContinents().getAllByRole('button', { pressed: false })).toHaveLength(MUSEES.length);
    // Chaque continent annonce son musée.
    expect(barreContinents().getByRole('button', { name: /Europe.*Louvre/ })).toBeTruthy();
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryByRole('button', { name: /^aller |rotation auto/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /accueil/i })).toBeNull();
    expect(screen.queryByTestId('transition-vitesse')).toBeNull();
    expect(screen.queryByTestId('nuages')).toBeNull();
  });

  it('depuis la liste, tourne vers le musée du continent et ouvre sa fiche', () => {
    afficher();
    const louvre = MUSEES.find((m) => m.id === 'louvre')!;
    const bouton = barreContinents().getByRole('button', { name: /^Europe/ });
    fireEvent.click(bouton);
    expect(faux.controle.allerVers).toHaveBeenCalledWith(...positionCarte(louvre));
    expect(bouton.getAttribute('aria-pressed')).toBe('true');
    const fiche = screen.getByRole('dialog', { name: 'Musée du Louvre' });
    expect(within(fiche).getByText(/Paris, France/)).toBeTruthy();

    // À la fermeture, le focus revient sur le bouton du continent.
    fireEvent.click(within(fiche).getByRole('button', { name: 'Fermer la fiche' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(bouton);
  });

  it.each(CONTINENTS.filter((c) => c.id === 'oceanie' || c.id === 'antarctique'))(
    'ne liste pas $nom, qui n’a pas de musée',
    (continent) => {
      afficher();
      expect(barreContinents().queryByRole('button', { name: new RegExp(continent.nom) })).toBeNull();
    },
  );

  it('ouvre le message de l’astronaute et rend le focus à la Lune', () => {
    afficher();
    const lune = screen.getByRole('button', { name: 'Explorer la Lune' });
    fireEvent.click(lune);
    expect(screen.getByRole('dialog', { name: 'Un message de la Lune' })).toBeTruthy();
    expect(faux.controle.revelerSurprise).toHaveBeenLastCalledWith('astronaute');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(lune);
  });

  it('ouvre le message du Soleil et lui rend le focus', () => {
    afficher();
    const soleil = screen.getByRole('button', { name: 'Saluer le Soleil' });
    fireEvent.click(soleil);
    const carte = screen.getByRole('dialog', { name: /Le Soleil/ });
    expect(carte.textContent).toMatch(/énergie/);
    expect(faux.controle.revelerSurprise).toHaveBeenLastCalledWith('soleil');
    fireEvent.click(within(carte).getByRole('button', { name: 'Fermer la surprise' }));
    expect(document.activeElement).toBe(soleil);
  });

  it('sans geste, relance la rotation après 30 s puis fait revenir le message 30 s plus tard', () => {
    vi.useFakeTimers();
    afficher();
    fireEvent.click(screen.getByRole('button', { name: 'tourner' }));
    expect(texteHaut().className).toContain('opacity-0');
    act(() => vi.advanceTimersByTime(DELAI_VEILLE_MS));
    expect(faux.controle.rotationAuto).toHaveBeenLastCalledWith(true);
    expect(texteHaut().className).toContain('opacity-0');
    act(() => vi.advanceTimersByTime(DELAI_VEILLE_MS));
    expect(texteHaut().className).toContain('opacity-100');
  });

  it('reste en place tant qu’une fiche de musée est ouverte', () => {
    vi.useFakeTimers();
    afficher();
    fireEvent.click(barreContinents().getByRole('button', { name: /^Europe/ }));
    act(() => vi.advanceTimersByTime(3 * DELAI_VEILLE_MS));
    expect(faux.controle.rotationAuto).not.toHaveBeenCalled();
    expect(texteHaut().className).toContain('opacity-0');
  });

  it('fait sortir les créatures là où l’on clique dans les océans', () => {
    afficher();
    expect(screen.queryByText('Explorer les océans')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'clic Pacifique' }));
    expect(faux.controle.revelerSurprise).toHaveBeenLastCalledWith('kraken', [-150, 4]);
    expect(screen.getByRole('dialog', { name: 'Le kraken du Pacifique' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer la surprise' }));
    fireEvent.click(screen.getByRole('button', { name: 'clic Atlantique' }));
    expect(faux.controle.revelerSurprise).toHaveBeenLastCalledWith('baleine', [-30, 40]);
    expect(screen.getByRole('dialog', { name: 'La baleine de l’Atlantique' })).toBeTruthy();
  });

  it('ouvre la fiche du musée cliqué sur la planète', () => {
    afficher();
    fireEvent.click(screen.getByRole('button', { name: 'clic vide' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'clic MASP' }));
    const masp = MUSEES.find((m) => m.id === 'masp')!;
    expect(faux.controle.allerVers).toHaveBeenCalledWith(...positionCarte(masp));
    expect(screen.getByRole('dialog', { name: masp.nom })).toBeTruthy();
    expect(barreContinents().getByRole('button', { name: /^Amérique du Sud/ }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(texteHaut().className).toContain('opacity-0');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('affiche le solde du casino', () => {
    afficher();
    expect(screen.getByText('100 tokens')).toBeTruthy();
  });

  it('montre le jeu du casino dans la fiche du musée', () => {
    afficher();
    fireEvent.click(barreContinents().getByRole('button', { name: /^Europe/ }));
    const jeu = within(screen.getByRole('dialog', { name: 'Musée du Louvre' })).getByRole('region', {
      name: 'Jeu du musée',
    });
    expect(within(jeu).getByText('Le Bonneteau')).toBeTruthy();
    expect(within(jeu).getByRole('button', { name: 'Entrer (gratuit)' })).toBeTruthy();
  });

  it('garde la liste des continents rabattue au départ, puis la ressort et la rabat', () => {
    afficher();
    const bascule = screen.getByRole('button', { name: 'Afficher les continents' });
    const liste = document.getElementById('liste-continents')!;
    expect(bascule.getAttribute('aria-expanded')).toBe('false');
    expect(bascule.getAttribute('aria-controls')).toBe('liste-continents');
    expect(liste.hasAttribute('inert')).toBe(true);

    fireEvent.click(bascule);
    expect(bascule.getAttribute('aria-expanded')).toBe('true');
    expect(bascule.getAttribute('aria-label')).toBe('Masquer les continents');
    expect(liste.hasAttribute('inert')).toBe(false);

    fireEvent.click(bascule);
    expect(bascule.getAttribute('aria-expanded')).toBe('false');
    expect(liste.hasAttribute('inert')).toBe(true);
  });

  it('efface le texte du haut quand on fait tourner la planète', () => {
    afficher();
    expect(texteHaut().className).toContain('opacity-100');
    fireEvent.click(screen.getByRole('button', { name: 'tourner' }));
    expect(texteHaut().className).toContain('opacity-0');
    // Le titre reste dans la page pour les lecteurs d'écran.
    expect(screen.getByRole('heading', { level: 1, name: 'Le tour du monde' })).toBeTruthy();
  });

  it('efface aussi le texte quand on choisit un continent', () => {
    afficher();
    fireEvent.click(barreContinents().getByRole('button', { name: /^Asie/ }));
    expect(texteHaut().className).toContain('opacity-0');
  });

  it('ouvre un musée sans WebGL et rend le focus au bouton', () => {
    faux.disponible = false;
    afficher();
    const bouton = barreContinents().getByRole('button', { name: /^Europe/ });
    fireEvent.click(bouton);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.activeElement).toBe(bouton);
    expect(faux.controle.allerVers).not.toHaveBeenCalled();
  });

  it('met en pause et reprend les animations', () => {
    afficher();
    fireEvent.click(screen.getByRole('button', { name: 'Mettre les animations en pause' }));
    expect(faux.controle.animationsActives).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre les animations' }));
    expect(faux.controle.animationsActives).toHaveBeenLastCalledWith(true);
  });

  it('dévoile la planète par un fondu en arrivant depuis l’accueil', () => {
    vi.useFakeTimers();
    afficher({ arriveeVitesse: true });
    expect(screen.getByTestId('transition-vitesse').className).toContain('vitesse--arrivee');
    expect(screen.queryByTestId('nuages')).toBeNull();
    act(() => vi.advanceTimersByTime(DUREE_ARRIVEE_MS));
    expect(screen.queryByTestId('transition-vitesse')).toBeNull();
  });

  it('écarte les nuages si un rideau est demandé à l’arrivée', () => {
    vi.useFakeTimers();
    afficher({ nuages: true });
    expect(screen.getByTestId('nuages').className).toContain('nuages--sortie');
    expect(screen.queryByTestId('transition-vitesse')).toBeNull();
    act(() => vi.advanceTimersByTime(DUREE_NUAGES_MS));
    expect(screen.queryByTestId('nuages')).toBeNull();
  });

  it('au retour du Louvre, tourne la planète vers lui et propose d’y entrer depuis sa fiche', () => {
    const louvre = MUSEES.find((m) => m.id === 'louvre')!;
    afficher({ musee: 'louvre' });
    expect(faux.controle.allerVers).toHaveBeenCalledWith(...positionCarte(louvre));
    fireEvent.click(screen.getByRole('button', { name: /^Europe/ }));
    expect(screen.getByRole('link', { name: /Entrer dans le musée/ }).getAttribute('href')).toBe('/musee/louvre');
  });

  it('au retour du Met, tourne la planète vers lui et propose d’y entrer', () => {
    const met = MUSEES.find((m) => m.id === 'metropolitan')!;
    afficher({ musee: 'metropolitan' });
    expect(faux.controle.allerVers).toHaveBeenCalledWith(...positionCarte(met));
    fireEvent.click(screen.getByRole('button', { name: /^Amérique du Nord/ }));
    expect(screen.getByRole('link', { name: /Entrer dans le musée/ }).getAttribute('href')).toBe('/musee/metropolitan');
  });

  it('au retour en nuages, garde l’écran couvert jusqu’à la planète, puis recule depuis le musée', () => {
    vi.useFakeTimers();
    const louvre = MUSEES.find((m) => m.id === 'louvre')!;
    afficher({ musee: 'louvre', nuages: true });
    expect(screen.getByTestId('nuages').className).toContain('nuages--couvert');
    expect(faux.controle.emergerDe).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(250));
    expect(screen.getByTestId('nuages').className).toContain('nuages--sortie');
    expect(faux.controle.emergerDe).toHaveBeenCalledWith(...positionCarte(louvre));
    expect(faux.controle.allerVers).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(DUREE_NUAGES_MS));
    expect(screen.queryByTestId('nuages')).toBeNull();
  });

  it('au retour en nuages sans 3D, les nuages s’écartent quand même', () => {
    vi.useFakeTimers();
    faux.disponible = false;
    afficher({ musee: 'louvre', nuages: true });
    act(() => vi.advanceTimersByTime(ATTENTE_MAX_RETOUR - 1));
    expect(screen.getByTestId('nuages').className).toContain('nuages--couvert');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId('nuages').className).toContain('nuages--sortie');
  });

  it('ignore un musée de retour inconnu', () => {
    afficher({ musee: 'inconnu' });
    expect(faux.controle.allerVers).not.toHaveBeenCalled();
  });
});
