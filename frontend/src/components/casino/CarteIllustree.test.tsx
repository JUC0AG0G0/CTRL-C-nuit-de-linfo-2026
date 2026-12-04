import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { carteDepuisCode } from '../../casino/commun/cartes';
import type { CodeCarte } from '../../casino/types';
import { OEUVRES_LOUVRE } from '../../musees/louvre/oeuvres';
import CarteIllustree from './CarteIllustree';

const afficher = (code: CodeCarte) => render(<CarteIllustree carte={carteDepuisCode(code)} />);
const images = (carte: HTMLElement) => Array.from(carte.querySelectorAll('img')).map((img) => img.getAttribute('src'));

describe('<CarteIllustree />', () => {
  afterEach(cleanup);

  it("affiche le titre, la valeur, l'illustration et la description de l'œuvre", () => {
    afficher('as-pique');
    const carte = screen.getByRole('figure', { name: 'as de pique' });
    const [premiere] = OEUVRES_LOUVRE;
    expect(screen.getByText(premiere.titre)).toBeTruthy();
    expect(screen.getByText(premiere.resume)).toBeTruthy();
    expect(carte.textContent).toContain('A♠');
    expect(images(carte)[1]).toContain('/illustrations/louvre-1.webp');
  });

  it.each([
    ['as-coeur', 'legendaire'],
    ['roi-pique', 'rare'],
    ['7-carreau', 'commune'],
  ] as const)('%s a le cadre %s', (code, rarete) => {
    afficher(code);
    expect(images(screen.getByRole('figure'))[0]).toContain(`cadre-${rarete}`);
  });

  it('écrit les cœurs et les carreaux en rouge, les piques et les trèfles en encre', () => {
    afficher('10-carreau');
    expect(screen.getByText('♦').parentElement?.className).toContain('text-red-700');
    cleanup();
    afficher('10-trefle');
    expect(screen.getByText('♣').parentElement?.className).toContain('text-[var(--encre)]');
  });

  it("montre la valeur et la couleur en grand quand la carte n'a pas d'œuvre", () => {
    afficher('roi-trefle');
    const carte = screen.getByRole('figure', { name: 'roi de trèfle' });
    expect(screen.getByText('roi de trèfle')).toBeTruthy();
    expect(screen.getAllByText('♣')).toHaveLength(2);
    expect(images(carte)).toHaveLength(1);
  });

  it('face cachée, elle ne révèle rien', () => {
    render(<CarteIllustree carte={carteDepuisCode('as-pique')} cachee />);
    expect(screen.getByRole('img', { name: 'carte cachée' })).toBeTruthy();
    expect(screen.queryByRole('figure')).toBeNull();
    expect(screen.queryByText(OEUVRES_LOUVRE[0].titre)).toBeNull();
  });

  it('applique la largeur demandée', () => {
    render(<CarteIllustree className="w-40" />);
    expect(screen.getByRole('img', { name: 'carte cachée' }).className).toContain('w-40');
  });
});
