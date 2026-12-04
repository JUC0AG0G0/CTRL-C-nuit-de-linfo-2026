import { cleanup, fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rendreAvecCasino } from '../../casino/test/rendreAvecCasino';
import type { SlugMusee } from '../../casino/types';
import Musee from './Musee';

// Registre simulé : seule la fusée a un jeu, le blackjack n'en a pas encore
vi.mock('../../casino/jeux', () => ({ COMPOSANTS_JEUX: { fusee: () => <p>jeu de la fusée</p> } }));

function afficher(chemin: string, museesDebloques: SlugMusee[] = []) {
  return rendreAvecCasino(
    <Routes>
      <Route path="/musees/:slug" element={<Musee />} />
      <Route path="/" element={<p>planète</p>} />
    </Routes>,
    { chemin, sauvegarde: { museesDebloques } },
  );
}

describe('<Musee />', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('redirige un slug inconnu vers l’accueil', () => {
    afficher('/musees/nimporte-quoi');
    expect(screen.getByText('planète')).toBeTruthy();
  });

  it('redirige un musée non débloqué vers l’accueil', () => {
    afficher('/musees/blackjack', ['fusee']);
    expect(screen.getByText('planète')).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it("affiche l'exposition d'un musée débloqué, le solde et « Jeu bientôt disponible »", () => {
    afficher('/musees/blackjack', ['blackjack']);
    expect(screen.getByRole('heading', { level: 1, name: 'Le XXIe Siècle' })).toBeTruthy();
    expect(screen.getByText(/Le jeu du musée : Musée du Palais \(Cité interdite\)/)).toBeTruthy();
    expect(screen.getByText(/Approche-toi de 21/)).toBeTruthy();
    expect(screen.getByText('100 tokens')).toBeTruthy();
    expect(screen.getByText('Jeu bientôt disponible')).toBeTruthy();
  });

  it('affiche le jeu enregistré dans COMPOSANTS_JEUX', () => {
    afficher('/musees/fusee', ['fusee']);
    expect(screen.getByText('jeu de la fusée')).toBeTruthy();
    expect(screen.queryByText('Jeu bientôt disponible')).toBeNull();
  });

  it('ramène sur la planète avec le lien « Retour à la planète »', () => {
    afficher('/musees/blackjack', ['blackjack']);
    fireEvent.click(screen.getByRole('link', { name: /Retour à la planète/ }));
    expect(screen.getByText('planète')).toBeTruthy();
  });
});
