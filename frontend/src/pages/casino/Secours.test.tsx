import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { carteDepuisCode } from '../../casino/commun/cartes';
import { commencer, commencerDepuis } from '../../casino/jeux/secours/secours.regles';
import { lireSauvegarde } from '../../casino/sauvegarde/stockage';
import { rendreAvecCasino } from '../../casino/test/rendreAvecCasino';
import type { CodeCarte } from '../../casino/types';
import Secours from './Secours';

// Le paquet de chaque test est choisi : seul le mélange est remplacé
vi.mock('../../casino/jeux/secours/secours.regles', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../casino/jeux/secours/secours.regles')>();
  return { ...original, commencer: vi.fn() };
});

function avecPaquet(...codes: CodeCarte[]) {
  vi.mocked(commencer).mockImplementation(() => commencerDepuis(codes.map(carteDepuisCode)));
}

function afficher(solde: number) {
  return rendreAvecCasino(
    <Routes>
      <Route path="/secours" element={<Secours />} />
      <Route path="/exploration" element={<p>planète</p>} />
    </Routes>,
    { chemin: '/secours', sauvegarde: { solde } },
  );
}

const bouton = (nom: string | RegExp) => screen.getByRole('button', { name: nom });
const solde = () => lireSauvegarde().solde;

describe('<Secours />', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.mocked(commencer).mockReset();
  });

  it('refuse une nouvelle série avec 50 tokens', () => {
    afficher(50);
    expect(screen.getByRole('heading', { level: 1, name: 'Plus haut ou plus bas' })).toBeTruthy();
    expect(screen.getByText('Le secours est réservé aux joueurs qui ont moins de 5 tokens.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Commencer une série' })).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: '← Planète' }));
    expect(screen.getByText('planète')).toBeTruthy();
  });

  it('crédite 2 tokens par bonne réponse et affiche les probabilités', () => {
    avecPaquet('5-pique', 'roi-coeur', '2-trefle', '3-carreau');
    afficher(3);
    fireEvent.click(bouton('Commencer une série'));

    expect(screen.getByRole('img', { name: '5 de pique' })).toBeTruthy();
    // Restent roi, 2 et 3 : une plus haute, deux plus basses
    expect(bouton('Plus haut (33\u00a0%)')).toBeTruthy();
    fireEvent.click(bouton('Plus bas (67\u00a0%)'));
    // Le roi sort : erreur
    expect(solde()).toBe(3);
    expect(screen.getByText(/Raté/)).toBeTruthy();
    expect(screen.getByRole('img', { name: '5 de pique' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'roi de cœur' })).toBeTruthy();

    avecPaquet('5-pique', 'roi-coeur', '2-trefle');
    fireEvent.click(bouton('Nouvelle série'));
    fireEvent.click(bouton(/^Plus haut/));
    expect(solde()).toBe(5);
    expect(screen.getByText('Série : 1')).toBeTruthy();
    expect(screen.getByText('Tokens gagnés : 2')).toBeTruthy();
  });

  it('affiche deux probabilités dont la somme fait 100 %, même à 12,5 %', () => {
    // Une carte plus haute sur huit : 12,5 % et 87,5 % s'arrondiraient tous deux vers le haut
    avecPaquet('9-pique', 'roi-coeur', '2-pique', '3-pique', '4-pique', '5-pique', '6-pique', '7-pique', '8-pique');
    afficher(3);
    fireEvent.click(bouton('Commencer une série'));
    expect(bouton('Plus haut (13\u00a0%)')).toBeTruthy();
    expect(bouton('Plus bas (87\u00a0%)')).toBeTruthy();
  });

  it("s'arrête au plafond de 20 tokens", () => {
    // Cartes croissantes : chaque « Plus haut » est gagnant, de 3 à 19 tokens en 8 réponses
    avecPaquet('2-pique', '3-pique', '4-pique', '5-pique', '6-pique', '7-pique', '8-pique', '9-pique', '10-pique', 'valet-pique', 'dame-pique');
    afficher(3);
    fireEvent.click(bouton('Commencer une série'));
    for (let i = 0; i < 8; i++) fireEvent.click(bouton(/^Plus haut/));
    expect(solde()).toBe(19);

    // À 19 tokens, une bonne réponse ne rapporte plus que 1 token
    fireEvent.click(bouton(/^Plus haut/));
    expect(solde()).toBe(20);
    expect(screen.getByText('Plafond atteint : 20 tokens.')).toBeTruthy();
    expect(screen.getByText('Tokens gagnés : 17')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Plus haut/ })).toBeNull();
  });

  it('continue la série au-delà de 5 tokens', () => {
    avecPaquet('5-pique', '9-coeur', 'roi-trefle', '2-carreau');
    afficher(4);
    fireEvent.click(bouton('Commencer une série'));
    fireEvent.click(bouton(/^Plus haut/));
    expect(solde()).toBe(6);
    fireEvent.click(bouton(/^Plus haut/));
    expect(solde()).toBe(8);
    expect(screen.getByText('Série : 2')).toBeTruthy();
    fireEvent.click(bouton(/^Plus haut/));
    // Le 2 sort : erreur, et plus de nouvelle série avec 8 tokens
    expect(screen.getByText(/Raté/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Nouvelle série' })).toBeNull();
    expect(screen.getByText('Le secours est réservé aux joueurs qui ont moins de 5 tokens.')).toBeTruthy();
  });

  it("un double clic sur « Plus haut » ne tire et ne crédite qu'une fois", () => {
    avecPaquet('5-pique', '9-coeur', 'roi-trefle', '2-carreau');
    afficher(3);
    fireEvent.click(bouton('Commencer une série'));
    const plusHaut = bouton(/^Plus haut/);
    act(() => {
      fireEvent.click(plusHaut);
      fireEvent.click(plusHaut);
    });
    expect(solde()).toBe(5);
    expect(screen.getByText('Série : 1')).toBeTruthy();
    expect(screen.getByRole('img', { name: '9 de cœur' })).toBeTruthy();
  });

  it("un double clic sur « Commencer une série » ne mélange qu'une fois", () => {
    avecPaquet('5-pique', '9-coeur');
    afficher(3);
    const commencerBouton = bouton('Commencer une série');
    act(() => {
      fireEvent.click(commencerBouton);
      fireEvent.click(commencerBouton);
    });
    expect(commencer).toHaveBeenCalledTimes(1);
  });

  it('termine sur « Plus de cartes » quand il ne reste que des cartes égales', () => {
    avecPaquet('7-pique', '7-coeur');
    afficher(3);
    fireEvent.click(bouton('Commencer une série'));
    fireEvent.click(bouton(/^Plus bas/));
    expect(screen.getByText(/Plus de cartes/)).toBeTruthy();
    expect(solde()).toBe(3);
  });
});
