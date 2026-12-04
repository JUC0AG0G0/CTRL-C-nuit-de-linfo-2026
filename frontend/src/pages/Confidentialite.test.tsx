import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Confidentialite from './Confidentialite';

function section(titre: string): HTMLElement {
  return screen.getByRole('heading', { level: 2, name: titre }).closest('section') as HTMLElement;
}

describe('<Confidentialite />', () => {
  beforeEach(() => {
    render(
      <MemoryRouter>
        <Confidentialite />
      </MemoryRouter>,
    );
  });

  afterEach(cleanup);

  it('explique que la progression du casino reste dans le navigateur', () => {
    const casino = section('Progression du casino');
    expect(casino.textContent).toContain('localStorage');
    expect(casino.textContent).toContain('jamais envoyée');
  });

  it('dit où effacer le profil et ce que reçoit le serveur MCP', () => {
    expect(within(section('Ton profil de visite')).getByRole('link', { name: 'Mon profil' }).getAttribute('href')).toBe(
      '/connexion',
    );
    expect(section('Assistant IA (MCP)').textContent).toContain('jamais tes messages');
    expect(section('Tes droits').textContent).toContain('CNIL');
  });

  it('explique le stockage local de la décision Data Detective', () => {
    expect(section('Défi Data Detective').textContent).toContain('localStorage');
    expect(section('Défi Data Detective').textContent).toContain('motif');
  });

  it('tutoie le visiteur, comme le reste du site', () => {
    expect(document.body.textContent).not.toMatch(/\bvous\b/i);
  });
});
