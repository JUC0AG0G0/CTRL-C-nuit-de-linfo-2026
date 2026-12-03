import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLE_PROFIL, lirePseudo } from '../profil';
import Connexion from './Connexion';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

function afficher() {
  render(
    <MemoryRouter initialEntries={['/connexion']}>
      <Routes>
        <Route path="/connexion" element={<Connexion />} />
        <Route path="/exploration" element={<h1>Exploration</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

const champ = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Ton pseudo' });
const enregistrer = () => fireEvent.click(screen.getByRole('button', { name: 'Enregistrer et explorer' }));

describe('profil de visite', () => {
  it('valide, enregistre et ouvre l’exploration', () => {
    afficher();
    enregistrer();
    expect(screen.getByRole('alert').textContent).toMatch(/2 à 24/);
    expect(document.activeElement).toBe(champ());
    fireEvent.change(champ(), { target: { value: '  Lina  ' } });
    enregistrer();
    expect(lirePseudo()).toBe('Lina');
    expect(screen.getByRole('heading', { name: 'Exploration' })).toBeTruthy();
  });

  it('préremplit un profil et permet de le modifier', () => {
    localStorage.setItem(CLE_PROFIL, 'Lina');
    afficher();
    expect(champ().value).toBe('Lina');
    fireEvent.change(champ(), { target: { value: 'Marie' } });
    enregistrer();
    expect(lirePseudo()).toBe('Marie');
  });

  it('efface le profil puis permet de continuer en invité', () => {
    localStorage.setItem(CLE_PROFIL, 'Lina');
    afficher();
    fireEvent.click(screen.getByRole('button', { name: 'Effacer mon profil' }));
    expect(screen.getByRole('status')).toBeTruthy();
    expect(lirePseudo()).toBe('');
    fireEvent.click(screen.getByRole('link', { name: 'Continuer en invité' }));
    expect(screen.getByRole('heading', { name: 'Exploration' })).toBeTruthy();
  });

  it('garde le parcours invité disponible si le stockage est bloqué', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error(); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error(); });
    afficher();
    fireEvent.change(champ(), { target: { value: 'Lina' } });
    enregistrer();
    expect(screen.getByRole('alert').textContent).toMatch(/bloque/);
    fireEvent.click(screen.getByRole('link', { name: 'Continuer en invité' }));
    expect(screen.getByRole('heading', { name: 'Exploration' })).toBeTruthy();
  });
});
