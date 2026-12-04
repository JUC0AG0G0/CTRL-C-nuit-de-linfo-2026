import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ControleMusee } from '../musees/interieur/creerScene';
import { OEUVRES_LOUVRE } from '../musees/louvre/oeuvres';

const faux = vi.hoisted(() => ({
  disponible: true,
  controle: {
    inspecter: vi.fn(),
    quitterInspection: vi.fn(),
    allerVersOeuvre: vi.fn(),
    joystick: vi.fn(),
    cadrerInspection: vi.fn(),
    info: vi.fn(() => ({ appels: 21, triangles: 7400, qualite: 'normal' as const })),
  },
}));

type Rappels = {
  onControle?: (c: ControleMusee | null) => void;
  onOeuvre?: (slug: string) => void;
  onArrivee?: (slug: string) => void;
  onZone?: (nom: string) => void;
  onAnnonce?: (texte: string) => void;
  onFondClique?: () => void;
};

// La vraie scène a besoin de WebGL : un double fournit les commandes et des boutons pour déclencher ses rappels.
vi.mock('../musees/interieur/SceneMusee', () => ({
  default: function FausseScene(p: Rappels) {
    useEffect(() => {
      if (faux.disponible) p.onControle?.(faux.controle);
      return () => p.onControle?.(null);
    }, [p.onControle]);
    return (
      <div>
        <button type="button" onClick={() => p.onOeuvre?.('iter-etape-fusion')}>
          clic ITER
        </button>
        <button type="button" onClick={() => p.onArrivee?.('roman-le-plus-vendu')}>
          arrivée roman
        </button>
        <button type="button" onClick={() => p.onArrivee?.('inconnue')}>
          arrivée inconnue
        </button>
        <button type="button" onClick={() => p.onZone?.('la Grande Galerie')}>
          zone galerie
        </button>
        <button type="button" onClick={() => p.onAnnonce?.('Un chat traverse la Grande Galerie !')}>
          chat
        </button>
        <button type="button" onClick={() => p.onFondClique?.()}>
          fond
        </button>
      </div>
    );
  },
}));

vi.mock('../musees/interieurs', async (original) => ({
  ...(await original<typeof import('../musees/interieurs')>()),
  prechargerPlanete: () => Promise.resolve(),
}));

import { DUREE_ACCUMULATION_MS, DUREE_NUAGES_MS } from '../components/TransitionNuages';
import { ATTENTE_MAX_CHARGEMENT, DUREE_ANNONCE } from '../musees/interieur/PageInterieur';
import MuseeLouvre from './MuseeLouvre';

function afficher(chemin = '/musee/louvre', state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: chemin.split('?')[0], search: chemin.includes('?') ? `?${chemin.split('?')[1]}` : '', state }]}>
      <MuseeLouvre />
    </MemoryRouter>,
  );
}

const liste = () => within(screen.getByRole('navigation', { name: 'Œuvres du musée' }));
const bouton = (nom: string) => screen.getByRole('button', { name: nom });

describe('<MuseeLouvre />', () => {
  beforeEach(() => {
    faux.disponible = true;
    Object.values(faux.controle).forEach((f) => f.mockClear());
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('affiche le titre, la salle, la liste des 10 œuvres et le retour vers la planète', () => {
    afficher();
    expect(screen.getByRole('heading', { level: 1, name: 'Le Louvre' })).toBeTruthy();
    expect(screen.getByText(/Tu es dans le Hall Napoléon/)).toBeTruthy();
    expect(liste().getAllByRole('button', { pressed: false })).toHaveLength(OEUVRES_LOUVRE.length);
    expect(screen.getByRole('link', { name: /planète/ }).getAttribute('href')).toBe('/');
    expect(screen.getByTestId('joystick')).toBeTruthy();
    fireEvent.click(bouton('zone galerie'));
    expect(screen.getByText(/Tu es dans la Grande Galerie/)).toBeTruthy();
  });

  it('depuis la liste : le personnage marche jusqu’à l’œuvre, puis le cartel s’ouvre', () => {
    afficher();
    const roman = liste().getByRole('button', { name: /Roman le plus vendu/ });
    fireEvent.click(roman);
    expect(faux.controle.allerVersOeuvre).toHaveBeenCalledWith('roman-le-plus-vendu');
    expect(within(roman).getByText('J’y vais…')).toBeTruthy();

    fireEvent.click(bouton('arrivée inconnue'));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(bouton('arrivée roman'));
    expect(faux.controle.inspecter).toHaveBeenCalledWith('roman-le-plus-vendu');
    expect(screen.getByRole('dialog', { name: /Roman le plus vendu/ })).toBeTruthy();
    expect(roman.getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByTestId('joystick')).toBeNull();

    // L'œuvre se centre dans la place que laissent le cartel et la liste.
    expect(faux.controle.cadrerInspection).toHaveBeenCalled();
    expect(screen.getByText(/L’œuvre tourne toute seule/)).toBeTruthy();

    // Une autre œuvre depuis la liste, pendant l'inspection : directement.
    fireEvent.click(liste().getByRole('button', { name: /ITER/ }));
    expect(faux.controle.inspecter).toHaveBeenLastCalledWith('iter-etape-fusion');

    fireEvent.click(bouton('Fermer l’œuvre'));
    expect(faux.controle.quitterInspection).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement?.textContent).toMatch(/ITER/);
  });

  it('ouvre l’œuvre cliquée dans la scène, et la ferme d’un clic dans le vide', () => {
    afficher();
    fireEvent.click(bouton('clic ITER'));
    expect(screen.getByRole('dialog', { name: /ITER/ })).toBeTruthy();
    fireEvent.click(bouton('fond'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('annonce les événements, puis l’annonce s’efface', () => {
    vi.useFakeTimers();
    afficher();
    fireEvent.click(bouton('chat'));
    const statut = screen.getByRole('status');
    expect(statut.textContent).toBe('Un chat traverse la Grande Galerie !');
    act(() => vi.advanceTimersByTime(DUREE_ANNONCE));
    expect(statut.textContent).toBe('');
  });

  it('arrive avec la liste des œuvres repliée, et la déplie', () => {
    afficher();
    const bascule = bouton('Afficher les œuvres');
    expect(bascule.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById('liste-oeuvres')?.hasAttribute('inert')).toBe(true);
    fireEvent.click(bascule);
    expect(bascule.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('liste-oeuvres')?.hasAttribute('inert')).toBe(false);
  });

  it('sans 3D : la liste ouvre directement le cartel, sans aide pour tourner l’objet', () => {
    faux.disponible = false;
    afficher();
    expect(screen.queryByTestId('joystick')).toBeNull();
    fireEvent.click(liste().getByRole('button', { name: /colonie lunaire/ }));
    expect(screen.getByRole('dialog', { name: /colonie lunaire/ })).toBeTruthy();
    expect(screen.queryByText(/L’œuvre tourne toute seule/)).toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('affiche les mesures de rendu avec ?perf', () => {
    vi.useFakeTimers();
    afficher('/musee/louvre?perf');
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText(/21 appels · 7 k triangles · normal/)).toBeTruthy();
  });

  it('arrivée depuis la planète : les nuages s’écartent quand la scène est prête', () => {
    vi.useFakeTimers();
    afficher('/musee/louvre', { nuages: true });
    expect(screen.getByTestId('nuages').className).toContain('nuages--couvert');
    act(() => vi.advanceTimersByTime(250));
    expect(screen.getByTestId('nuages').className).toContain('nuages--sortie');
    act(() => vi.advanceTimersByTime(DUREE_NUAGES_MS));
    expect(screen.queryByTestId('nuages')).toBeNull();
  });

  it('retour à la planète : les nuages s’accumulent, puis on part sous leur couverture', async () => {
    vi.useFakeTimers();
    function Planete() {
      const { state } = useLocation();
      return <p>Sur la planète {JSON.stringify(state)}</p>;
    }
    render(
      <MemoryRouter initialEntries={['/musee/louvre']}>
        <Routes>
          <Route path="/musee/louvre" element={<MuseeLouvre />} />
          <Route path="/" element={<Planete />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('link', { name: /planète/ }));
    expect(screen.getByTestId('nuages').className).toContain('nuages--accumulation');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DUREE_ACCUMULATION_MS - 10);
    });
    expect(screen.queryByText(/Sur la planète/)).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    const arrivee = screen.getByText(/Sur la planète/).textContent;
    expect(arrivee).toContain('"musee":"louvre"');
    expect(arrivee).toContain('"nuages":true');
  });

  it('sans 3D, les nuages s’écartent quand même au bout d’un moment', () => {
    vi.useFakeTimers();
    faux.disponible = false;
    afficher('/musee/louvre', { nuages: true });
    act(() => vi.advanceTimersByTime(ATTENTE_MAX_CHARGEMENT - 1));
    expect(screen.getByTestId('nuages').className).toContain('nuages--couvert');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId('nuages').className).toContain('nuages--sortie');
  });
});
