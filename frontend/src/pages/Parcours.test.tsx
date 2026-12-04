import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ParcoursDetail } from '../parcours/api';
import Parcours from './Parcours';

const visite: ParcoursDetail = {
  slug: 'espace-et-sante-6161eb',
  titre: 'Espace et santé pour Léo',
  description: 'Une visite pour un enfant curieux.',
  dureeMinutes: 8,
  nbEtapes: 2,
  source: 'mcp',
  etapes: [
    {
      ordre: 1,
      commentaire: 'Bienvenue ! Commençons par le ciel.',
      oeuvre: {
        slug: 'trou-noir',
        titre: 'Première image d’un trou noir',
        annee: 2019,
        resume: 'Une image qu’on croyait impossible.',
        domaine: 'astronomie',
        imageUrl: null,
        imageAlt: null,
        salle: { slug: 'explorer-l-univers', nom: 'Explorer l’Univers' },
      },
    },
    {
      ordre: 2,
      commentaire: '',
      oeuvre: {
        slug: 'mystere',
        titre: 'Une réussite sans date',
        annee: null,
        resume: '',
        domaine: null,
        imageUrl: null,
        imageAlt: null,
        salle: null,
      },
    },
  ],
};

function reponse(status: number, corps: unknown = {}) {
  return { ok: status < 400, status, json: () => Promise.resolve(corps) };
}

function afficher(slug = visite.slug) {
  render(
    <MemoryRouter initialEntries={[`/parcours/${slug}`]}>
      <Routes>
        <Route path="/parcours/:slug" element={<Parcours />} />
        <Route path="/" element={<h1>Accueil</h1>} />
        <Route path="/parcours" element={<h1>Toutes</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('page Parcours', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('affiche la visite chargée depuis l’API, étapes dans l’ordre', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reponse(200, visite));
    vi.stubGlobal('fetch', fetchMock);
    afficher();

    expect(screen.getByRole('status').textContent).toBe('Chargement de la visite…');
    expect(await screen.findByRole('heading', { level: 1, name: 'Espace et santé pour Léo' })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('/api/parcours/espace-et-sante-6161eb', expect.anything());

    const infos = within(screen.getByRole('list', { name: 'Informations sur la visite' }));
    expect(infos.getByText('8 min')).toBeTruthy();
    expect(infos.getByText('2 étapes')).toBeTruthy();
    expect(infos.getByText('Composée par une IA')).toBeTruthy();
    expect(screen.getByText('Une visite pour un enfant curieux.')).toBeTruthy();

    const etapes = within(screen.getByRole('list', { name: 'Étapes de la visite' })).getAllByRole('heading', { level: 2 });
    expect(etapes.map((titre) => titre.textContent)).toEqual([
      'Étape 1 : Première image d’un trou noir',
      'Étape 2 : Une réussite sans date',
    ]);
    expect(screen.getByText('2019')).toBeTruthy();
    expect(screen.getByText('Salle « Explorer l’Univers »')).toBeTruthy();
    expect(screen.getByText('Bienvenue ! Commençons par le ciel.')).toBeTruthy();
    expect(screen.getByText('Une image qu’on croyait impossible.')).toBeTruthy();
  });

  it('n’affiche pas deux fois le résumé déjà repris par le guide', async () => {
    const etape = { ...visite.etapes[0], commentaire: 'Regarde : Une image qu’on croyait impossible.' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reponse(200, { ...visite, etapes: [etape] })));
    afficher();

    expect(await screen.findByText('Regarde : Une image qu’on croyait impossible.')).toBeTruthy();
    expect(screen.queryByText('Une image qu’on croyait impossible.')).toBeNull();
  });

  it('n’affiche pas le badge IA pour une visite du musée', async () => {
    const duMusee = { ...visite, source: 'musee', nbEtapes: 1, description: '', etapes: [visite.etapes[0]] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reponse(200, duMusee)));
    afficher();

    expect(await screen.findByText('1 étape')).toBeTruthy();
    expect(screen.queryByText('Composée par une IA')).toBeNull();
  });

  it('indique une visite introuvable et propose de revenir au musée', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reponse(404)));
    afficher('inconnue');

    expect(await screen.findByRole('heading', { level: 1, name: 'Visite introuvable' })).toBeTruthy();
    fireEvent.click(screen.getAllByRole('link', { name: 'Retour à la planète' })[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Accueil' })).toBeTruthy();
  });

  it('mène à la liste de toutes les visites', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reponse(200, visite)));
    afficher();

    await screen.findByRole('heading', { level: 1, name: 'Espace et santé pour Léo' });
    fireEvent.click(screen.getByRole('link', { name: 'Toutes les visites' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Toutes' })).toBeTruthy();
  });

  it('signale une erreur et recharge la visite à la demande', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('réseau')).mockResolvedValueOnce(reponse(200, visite));
    vi.stubGlobal('fetch', fetchMock);
    afficher();

    expect((await screen.findByRole('alert')).textContent).toBe('Impossible de charger la visite pour le moment.');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Espace et santé pour Léo' })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('abandonne la requête si on quitte la page avant la réponse', async () => {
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
