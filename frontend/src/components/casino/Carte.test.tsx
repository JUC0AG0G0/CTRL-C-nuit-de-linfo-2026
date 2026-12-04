import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { carteDepuisCode } from '../../casino/commun/cartes';
import Carte from './Carte';

describe('<Carte />', () => {
  afterEach(cleanup);

  it('annonce « as de pique » et affiche sa valeur et son symbole', () => {
    render(<Carte carte={carteDepuisCode('as-pique')} />);
    const carte = screen.getByRole('img', { name: 'as de pique' });
    expect(carte.textContent).toContain('A');
    expect(carte.textContent).toContain('♠');
  });

  it('affiche les cœurs et les carreaux en rouge, les piques et les trèfles en encre', () => {
    render(
      <>
        <Carte carte={carteDepuisCode('10-coeur')} />
        <Carte carte={carteDepuisCode('2-trefle')} />
      </>,
    );
    expect(screen.getByRole('img', { name: '10 de cœur' }).className).toContain('text-red-700');
    expect(screen.getByRole('img', { name: '2 de trèfle' }).className).not.toContain('text-red-700');
  });

  it('annonce « carte cachée » sans révéler la valeur', () => {
    render(<Carte carte={carteDepuisCode('roi-carreau')} cachee />);
    const carte = screen.getByRole('img', { name: 'carte cachée' });
    expect(carte.textContent).not.toMatch(/R|♦/);
  });

  it('montre le dos de la carte quand aucune carte n’est fournie', () => {
    render(<Carte />);
    expect(screen.getByRole('img', { name: 'carte cachée' })).toBeTruthy();
  });
});
