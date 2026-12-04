import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GuideIa, { URL_MCP } from './GuideIa';

function afficher() {
  render(
    <MemoryRouter>
      <GuideIa />
    </MemoryRouter>,
  );
}

describe('page Guide IA', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('donne l’adresse en ligne du serveur MCP et les huit outils', () => {
    render(
      <MemoryRouter>
        <GuideIa />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Brancher une IA sur le musée' })).toBeTruthy();
    expect(URL_MCP).toBe('https://ctrlc-ndi-2026.julescorneille.fr/api/mcp');
    expect(screen.getAllByText(URL_MCP, { exact: false }).length).toBeGreaterThanOrEqual(3);
    const sectionOutils = screen.getByRole('heading', { level: 2, name: 'Ce que l’IA peut faire' }).parentElement;
    for (const outil of ['lister_musees', 'voir_musee', 'lister_salles', 'voir_salle', 'chercher_oeuvre', 'voir_oeuvre', 'proposer_visite', 'enregistrer_visite']) {
      expect(within(sectionOutils!).getByText(outil)).toBeTruthy();
    }
    expect(screen.getAllByText('jeton requis')).toHaveLength(1);
  });

  it('explique chaque client et ramène au musée', () => {
    render(
      <MemoryRouter>
        <GuideIa />
      </MemoryRouter>,
    );

    const sections = screen.getAllByRole('heading', { level: 2 }).map((titre) => titre.textContent);
    expect(sections).toEqual([
      'Ce que l’IA peut faire',
      'Claude',
      'ChatGPT',
      'VS Code (lecture et écriture)',
      'Cursor (lecture et écriture)',
      'Le jeton',
      'Exemples de demandes',
      'En cas de problème',
    ]);
    expect(screen.getByText(/\$\{input:jeton-musee\}/)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Retour à la planète' })[0].getAttribute('href')).toBe('/');
  });

  it('renvoie vers la liste des visites publiées', () => {
    afficher();
    expect(screen.getByRole('link', { name: 'Visites guidées' }).getAttribute('href')).toBe('/parcours');
  });

  it('copie l’adresse du serveur', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    afficher();

    fireEvent.click(screen.getByRole('button', { name: 'Copier l’adresse' }));
    expect(await screen.findByText('Adresse copiée')).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(URL_MCP);
  });

  it('prévient quand le presse-papiers refuse', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('refus')) } });
    afficher();

    fireEvent.click(screen.getByRole('button', { name: 'Copier l’adresse' }));
    expect(await screen.findByText('Copie impossible : sélectionne l’adresse')).toBeTruthy();
  });

  it('prévient quand le presse-papiers est absent', () => {
    vi.stubGlobal('navigator', {});
    afficher();

    fireEvent.click(screen.getByRole('button', { name: 'Copier l’adresse' }));
    expect(screen.getByText('Copie impossible : sélectionne l’adresse')).toBeTruthy();
  });
});
