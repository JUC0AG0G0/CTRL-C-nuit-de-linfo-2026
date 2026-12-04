import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ParcoursResume } from '../parcours/api';
import ListeParcours from './ListeParcours';

const visites: ParcoursResume[] = [
  {
    slug: 'l-essentiel-en-15-minutes',
    titre: 'L’essentiel en 15 minutes',
    description: 'Quatre réussites incontournables.',
    dureeMinutes: 15,
    nbEtapes: 4,
    source: 'musee',
  },
  { slug: 'energie-ia', titre: 'L’énergie de demain', description: '', dureeMinutes: 8, nbEtapes: 1, source: 'mcp' },
];

function reponse(status: number, corps: unknown = []) {
  return { ok: status < 400, status, json: () => Promise.resolve(corps) };
}

function afficher() {
  render(
    <MemoryRouter initialEntries={['/parcours']}>
      <Routes>
        <Route path="/parcours" element={<ListeParcours />} />
        <Route path="/parcours/:slug" element={<h1>Détail</h1>} />
        <Route path="/guide-ia" element={<h1>Guide</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('page Visites guidées', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('liste les visites avec le badge IA sur celles composées par une IA', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reponse(200, visites)));
    afficher();

    expect(screen.getByRole('heading', { level: 1, name: 'Visites guidées' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Chargement des visites…');

    const liste = within(await screen.findByRole('list', { name: 'Visites publiées' }));
    const cartes = liste.getAllByRole('listitem');
    expect(cartes).toHaveLength(2);
    expect(within(cartes[0]).getByText('15 min')).toBeTruthy();
    expect(within(cartes[0]).getByText('4 étapes')).toBeTruthy();
    expect(within(cartes[0]).getByText('Quatre réussites incontournables.')).toBeTruthy();
    expect(within(cartes[0]).queryByText('Composée par une IA')).toBeNull();
    expect(within(cartes[1]).getByText('1 étape')).toBeTruthy();
    expect(within(cartes[1]).getByText('Composée par une IA')).toBeTruthy();

    fireEvent.click(liste.getByRole('link', { name: 'L’énergie de demain' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Détail' })).toBeTruthy();
  });

  it('dit quand aucune visite n’est publiée et renvoie vers le guide IA', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reponse(200, [])));
    afficher();

    expect(await screen.findByText('Aucune visite publiée pour l’instant.')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Compose la tienne avec une IA' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Guide' })).toBeTruthy();
  });

  it('signale une erreur et recharge à la demande', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(reponse(500)).mockResolvedValueOnce(reponse(200, visites));
    vi.stubGlobal('fetch', fetchMock);
    afficher();

    expect((await screen.findByRole('alert')).textContent).toBe('Impossible de charger les visites pour le moment.');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('list', { name: 'Visites publiées' })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('abandonne la requête si on quitte la page avant la réponse', () => {
    let signal: AbortSignal | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, options: { signal: AbortSignal }) => {
        signal = options.signal;
        return new Promise((_resolve, rejeter) =>
          options.signal.addEventListener('abort', () => rejeter(new DOMException('annulé', 'AbortError'))),
        );
      }),
    );
    afficher();
    cleanup();

    expect(signal?.aborted).toBe(true);
  });
});
