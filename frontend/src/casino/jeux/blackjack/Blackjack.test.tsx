import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { carteDepuisCode } from '../../commun/cartes';
import { lireSauvegarde } from '../../sauvegarde/stockage';
import { rendreAvecCasino } from '../../test/rendreAvecCasino';
import type { CodeCarte } from '../../types';
import Blackjack from './Blackjack';
import { nouvelleMain, nouvelleMainDepuisPaquet } from './blackjack.regles';

// Le paquet de chaque test est choisi : seule la fonction qui mélange est remplacée
vi.mock('./blackjack.regles', async (importOriginal) => {
  const original = await importOriginal<typeof import('./blackjack.regles')>();
  return { ...original, nouvelleMain: vi.fn() };
});

function avecPaquet(...codes: CodeCarte[]) {
  vi.mocked(nouvelleMain).mockImplementation((mise) => nouvelleMainDepuisPaquet(mise, codes.map(carteDepuisCode)));
}

const bouton = (nom: string) => screen.getByRole('button', { name: nom });
const mainDe = (nom: string) => within(screen.getByRole('group', { name: nom }));

function distribuer(solde = 100) {
  rendreAvecCasino(<Blackjack />, { sauvegarde: { solde } });
  fireEvent.click(bouton('Distribuer'));
}

describe('<Blackjack />', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.mocked(nouvelleMain).mockReset();
  });

  it('propose les règles du jeu', () => {
    rendreAvecCasino(<Blackjack />);
    expect(bouton('Règles')).toBeTruthy();
  });

  it('débite la mise à la distribution et crédite une victoire', () => {
    // joueur 10 + 10 = 20 ; croupier 10 + 9 = 19
    avecPaquet('10-pique', '10-coeur', '10-trefle', '9-carreau');
    distribuer();
    expect(nouvelleMain).toHaveBeenCalledWith(5, expect.anything());
    expect(lireSauvegarde().solde).toBe(95);

    fireEvent.click(bouton('Rester'));
    expect(lireSauvegarde().solde).toBe(105);
    expect(screen.getByText(/Gagné/)).toBeTruthy();
  });

  it('mise le montant choisi dans le sélecteur', () => {
    avecPaquet('10-pique', '10-coeur', '10-trefle', '9-carreau');
    rendreAvecCasino(<Blackjack />);
    fireEvent.click(bouton('Augmenter la mise'));
    fireEvent.click(bouton('Distribuer'));
    expect(lireSauvegarde().solde).toBe(90);
  });

  it("un double clic sur Rester ne crédite qu'une fois", () => {
    avecPaquet('10-pique', '10-coeur', '10-trefle', '9-carreau');
    distribuer();
    const rester = bouton('Rester');
    act(() => {
      fireEvent.click(rester);
      fireEvent.click(rester);
    });
    expect(lireSauvegarde().solde).toBe(105);
    expect(lireSauvegarde().historique.blackjack).toHaveLength(1);
  });

  it('un double clic sur Distribuer ne débite qu’une fois', () => {
    avecPaquet('10-pique', '10-coeur', '10-trefle', '9-carreau');
    rendreAvecCasino(<Blackjack />);
    const distribuerBouton = bouton('Distribuer');
    act(() => {
      fireEvent.click(distribuerBouton);
      fireEvent.click(distribuerBouton);
    });
    expect(lireSauvegarde().solde).toBe(95);
  });

  it('désactive Doubler si le solde ne couvre pas la seconde mise', () => {
    avecPaquet('5-pique', '10-coeur', '6-trefle', '7-carreau');
    distribuer(7);
    expect((bouton('Doubler') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Pas assez de tokens pour doubler')).toBeTruthy();
  });

  it('doubler débite une seconde mise et termine la manche', () => {
    // joueur 5 + 6 = 11, reçoit 10 → 21 ; croupier 10 + 7 = 17
    avecPaquet('5-pique', '10-coeur', '6-trefle', '7-carreau', '10-pique');
    distribuer();
    fireEvent.click(bouton('Doubler'));
    expect(mainDe('Ta main').getAllByRole('img')).toHaveLength(3);
    expect(lireSauvegarde().solde).toBe(110);
    expect(lireSauvegarde().historique.blackjack?.[0]).toMatchObject({ mise: 10, gain: 20 });
  });

  it("un double clic sur Doubler ne débite qu'une seconde mise", () => {
    avecPaquet('5-pique', '10-coeur', '6-trefle', '7-carreau', '10-pique');
    distribuer();
    const doublerBouton = bouton('Doubler');
    act(() => {
      fireEvent.click(doublerBouton);
      fireEvent.click(doublerBouton);
    });
    expect(lireSauvegarde().solde).toBe(110);
  });

  it('cache la seconde carte du croupier pendant le tour du joueur, puis la révèle', () => {
    avecPaquet('10-pique', '10-coeur', '10-trefle', '9-carreau');
    distribuer();
    expect(mainDe('Main du croupier').getByRole('img', { name: 'carte cachée' })).toBeTruthy();
    expect(mainDe('Main du croupier').queryByRole('img', { name: '9 de carreau' })).toBeNull();

    fireEvent.click(bouton('Rester'));
    expect(mainDe('Main du croupier').queryByRole('img', { name: 'carte cachée' })).toBeNull();
    expect(mainDe('Main du croupier').getByRole('img', { name: '9 de carreau' })).toBeTruthy();
  });

  it('tirer ajoute une carte, et dépasser 21 fait perdre la mise', () => {
    avecPaquet('10-pique', '9-coeur', '6-trefle', '7-carreau', 'roi-pique');
    distribuer();
    fireEvent.click(bouton('Tirer'));
    expect(mainDe('Ta main').getAllByRole('img')).toHaveLength(3);
    expect(screen.getByText(/Perdu/)).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(95);
  });

  it("enregistre la manche dans l'historique du blackjack", () => {
    avecPaquet('10-pique', '10-coeur', '10-trefle', '9-carreau');
    distribuer();
    fireEvent.click(bouton('Rester'));
    expect(lireSauvegarde().historique.blackjack?.[0]).toMatchObject({
      mise: 5,
      gain: 10,
      decisions: [{ action: 'rester', main: ['10-pique', '10-trefle'], carteCroupier: '10-coeur' }],
    });
  });

  it('crédite un blackjack naturel dès la distribution et donne le focus à « Nouvelle main »', () => {
    avecPaquet('as-pique', '9-coeur', 'roi-trefle', '7-carreau');
    distribuer();
    expect(screen.getByText(/Blackjack/)).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(107);
    expect(document.activeElement).toBe(bouton('Nouvelle main'));
  });

  it('annonce une égalité', () => {
    avecPaquet('10-pique', '10-coeur', '8-trefle', '8-carreau');
    distribuer();
    fireEvent.click(bouton('Rester'));
    expect(screen.getByText(/Égalité/)).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(100);
  });

  it('« Nouvelle main » revient au choix de la mise', () => {
    avecPaquet('10-pique', '10-coeur', '10-trefle', '9-carreau');
    distribuer();
    expect(document.activeElement).toBe(bouton('Tirer'));
    fireEvent.click(bouton('Rester'));
    fireEvent.click(bouton('Nouvelle main'));
    expect(bouton('Distribuer')).toBeTruthy();
    expect(document.activeElement).toBe(bouton('Distribuer'));
    expect(screen.queryByRole('group', { name: 'Ta main' })).toBeNull();
  });

  it('désactive Distribuer si le solde ne couvre pas la mise minimale', () => {
    rendreAvecCasino(<Blackjack />, { sauvegarde: { solde: 2 } });
    expect((bouton('Distribuer') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(bouton('Distribuer'));
    expect(nouvelleMain).not.toHaveBeenCalled();
  });

  describe('risque et coach', () => {
    // joueur 10 + 6 = 16 ; croupier 10 + 7 caché ; pioche : 2. Inconnues 7 et 2 : une sur deux fait dépasser 21
    const PAQUET_16_CONTRE_10: CodeCarte[] = ['10-pique', '10-coeur', '6-trefle', '7-carreau', '2-pique'];
    const coach = () => screen.getByRole('region', { name: 'Coach' });

    it('affiche le risque de dépasser 21 pendant le tour du joueur', () => {
      avecPaquet(...PAQUET_16_CONTRE_10);
      distribuer();
      expect(screen.getByText(/Risque de dépasser 21 si tu tires : 50\s%/)).toBeTruthy();
      fireEvent.click(bouton('Rester'));
      expect(screen.queryByText(/Risque de dépasser 21/)).toBeNull();
    });

    it('alerte quand on tire avec un risque élevé', () => {
      avecPaquet(...PAQUET_16_CONTRE_10);
      distribuer();
      fireEvent.click(bouton('Tirer'));
      expect(coach().textContent).toContain('Tu as tiré à 16 avec 50\u00a0% de risque de dépasser 21.');
    });

    it("cite la stratégie optimale, puis s'efface à la main suivante", () => {
      avecPaquet(...PAQUET_16_CONTRE_10);
      distribuer();
      fireEvent.click(bouton('Rester'));
      expect(coach().textContent).toMatch(/Avec 16 contre 10 de .+, la stratégie optimale était de tirer, pas de rester\./);

      fireEvent.click(bouton('Nouvelle main'));
      fireEvent.click(bouton('Distribuer'));
      expect(coach().textContent).toBe('');
    });
  });
});
