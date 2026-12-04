import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { carteDepuisCode } from '../../commun/cartes';
import { hasardCrypto, hasardSequence } from '../../commun/hasard';
import { REGLES_JEUX } from '../../regles-jeux';
import { lireSauvegarde } from '../../sauvegarde/stockage';
import { rendreAvecCasino } from '../../test/rendreAvecCasino';
import type { CodeCarte, ResumeManche } from '../../types';
import Bluff, { recit } from './Bluff';
import { distribuer, distribuerDepuis } from './bluff.regles';

// Les cartes de chaque test sont choisies : seule la distribution (qui mélange) est remplacée
vi.mock('./bluff.regles', async (importOriginal) => {
  const original = await importOriginal<typeof import('./bluff.regles')>();
  return { ...original, distribuer: vi.fn() };
});

// Les tirages de l'IA aussi : `hasardCrypto` lit une séquence fixée par le test
vi.mock('../../commun/hasard', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../commun/hasard')>();
  return { ...original, hasardCrypto: { entier: vi.fn(), reel: vi.fn() } };
});

/** Fixe les cartes (joueur puis IA) et les tirages de l'IA ; le premier à parler reste celui du composant. */
function preparer(carteJoueur: CodeCarte, carteIa: CodeCarte, ...tirages: number[]) {
  vi.mocked(distribuer).mockImplementation((premier) =>
    distribuerDepuis(carteDepuisCode(carteJoueur), carteDepuisCode(carteIa), premier),
  );
  vi.mocked(hasardCrypto.reel).mockImplementation(hasardSequence(tirages.length > 0 ? tirages : [0.9]).reel);
}

/** Une manche passée où le joueur s'est couché face à une mise de l'IA. */
const coucheFaceAUneMise = (): ResumeManche => ({
  mise: 5,
  gain: 0,
  termineeLe: '2026-12-04T00:00:00.000Z',
  decisions: {
    premier: 'ia',
    actions: [
      { acteur: 'ia', action: 'miser' },
      { acteur: 'joueur', action: 'se-coucher' },
    ],
    carteJoueur: 'dame-coeur',
    carteIa: 'roi-pique',
  },
});
const historiqueDeCouches = (n: number) => ({ bluff: Array.from({ length: n }, coucheFaceAUneMise) });

const bouton = (nom: string) => screen.getByRole('button', { name: nom });
const carteIa = () => within(screen.getByRole('group', { name: "Carte de l'IA" })).getByRole('img');

function commencer(solde = 100) {
  rendreAvecCasino(<Bluff />, { sauvegarde: { solde } });
  fireEvent.click(bouton('Nouvelle manche'));
}

describe('<Bluff />', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.mocked(distribuer).mockReset();
  });

  it('propose les règles du jeu', () => {
    rendreAvecCasino(<Bluff />);
    // La modale est dans le DOM même fermée : son texte prouve que le bouton ouvre les règles de ce jeu
    expect(bouton('Règles')).toBeTruthy();
    expect(screen.getByText(REGLES_JEUX.bluff.but)).toBeTruthy();
  });

  it("débite l'ante et crédite le pot quand le joueur gagne à l'abattage", () => {
    // roi contre valet ; après le passe du joueur, l'IA passe aussi (0.9 ≥ 1/3)
    preparer('roi-coeur', 'valet-pique', 0.9);
    commencer();
    expect(distribuer).toHaveBeenCalledWith('joueur', hasardCrypto);
    expect(lireSauvegarde().solde).toBe(95);
    expect(carteIa().getAttribute('aria-label')).toBe('carte cachée');

    fireEvent.click(bouton('Passer'));
    expect(lireSauvegarde().solde).toBe(105);
    expect(screen.getByText("Tu passes. L'IA passe.")).toBeTruthy();
    expect(screen.getByText('Ta carte est la plus forte : tu remportes le pot de 10 tokens.')).toBeTruthy();
  });

  it("révèle la carte de l'IA quand le joueur se couche", () => {
    // Le roi de l'IA mise après un passe ; le joueur abandonne le pot
    preparer('valet-coeur', 'roi-pique');
    commencer();
    fireEvent.click(bouton('Passer'));
    expect(screen.getByText("Tu passes. L'IA mise.")).toBeTruthy();
    fireEvent.click(bouton('Se coucher'));

    expect(carteIa().getAttribute('aria-label')).toBe('roi de pique');
    expect(screen.getByText("Tu te couches : l'IA remporte le pot de 15 tokens.")).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(95);
  });

  it.each([
    ['roi-coeur', 'valet-pique', "L'IA se couche : tu remportes le pot de 15 tokens.", 105],
    ['valet-coeur', 'roi-pique', "La carte de l'IA est plus forte : l'IA remporte le pot de 20 tokens.", 90],
  ] as const)('le joueur mise avec %s contre %s', (joueur, ia, message, solde) => {
    preparer(joueur, ia);
    commencer();
    fireEvent.click(bouton('Miser'));
    expect(screen.getByText(message)).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(solde);
  });

  it("fait parler l'IA d'abord à la manche suivante", () => {
    preparer('roi-coeur', 'valet-pique', 0.9);
    commencer();
    fireEvent.click(bouton('Passer'));

    // Le roi de l'IA ouvre en misant (0 < 3α)
    preparer('dame-coeur', 'roi-pique', 0);
    fireEvent.click(bouton('Nouvelle manche'));
    expect(distribuer).toHaveBeenLastCalledWith('ia', hasardCrypto);
    expect(screen.getByText("L'IA mise.")).toBeTruthy();
    expect(screen.getByText('Pot : 15 tokens')).toBeTruthy();
    expect(bouton('Suivre')).toBeTruthy();
    expect(bouton('Se coucher')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Nouvelle manche' })).toBeNull();
  });

  it("un double clic sur Suivre ne débite et ne crédite qu'une fois", () => {
    // Le valet de l'IA bluffe après le passe du joueur (0 < 1/3), le joueur suit avec le roi
    preparer('roi-coeur', 'valet-pique', 0);
    commencer();
    fireEvent.click(bouton('Passer'));
    const suivre = bouton('Suivre');
    act(() => {
      fireEvent.click(suivre);
      fireEvent.click(suivre);
    });
    expect(lireSauvegarde().solde).toBe(110);
    expect(lireSauvegarde().historique.bluff).toHaveLength(1);
  });

  it("un double clic sur Nouvelle manche ne débite qu'une fois", () => {
    preparer('roi-coeur', 'valet-pique');
    rendreAvecCasino(<Bluff />);
    const nouvelle = bouton('Nouvelle manche');
    act(() => {
      fireEvent.click(nouvelle);
      fireEvent.click(nouvelle);
    });
    expect(lireSauvegarde().solde).toBe(95);
    expect(distribuer).toHaveBeenCalledTimes(1);
  });

  it('désactive « Nouvelle manche » sous 10 tokens', () => {
    rendreAvecCasino(<Bluff />, { sauvegarde: { solde: 9 } });
    const nouvelle = bouton('Nouvelle manche') as HTMLButtonElement;
    expect(nouvelle.disabled).toBe(true);
    expect(screen.getByText('Il faut 10 tokens pour jouer une manche')).toBeTruthy();
    fireEvent.click(nouvelle);
    expect(lireSauvegarde().solde).toBe(9);
  });

  it("enregistre la manche avec ses décisions dans l'historique du bluff", () => {
    preparer('roi-coeur', 'valet-pique', 0.9);
    commencer();
    fireEvent.click(bouton('Passer'));
    expect(lireSauvegarde().historique.bluff?.[0]).toMatchObject({
      mise: 5,
      gain: 10,
      decisions: {
        premier: 'joueur',
        actions: [
          { acteur: 'joueur', action: 'passer' },
          { acteur: 'ia', action: 'passer' },
        ],
        carteJoueur: 'roi-coeur',
        carteIa: 'valet-pique',
      },
    });
  });

  it("l'IA mise avec le valet à 0.5 contre un joueur qui se couche toujours", () => {
    // À l'équilibre, le valet ne bluffe après un passe que sous 1/3 ; contre ce joueur, sous 0.8
    preparer('dame-coeur', 'valet-pique', 0.5);
    rendreAvecCasino(<Bluff />, { sauvegarde: { historique: historiqueDeCouches(10) } });
    expect(screen.getByText("Style de l'IA : bluffe plus")).toBeTruthy();
    fireEvent.click(bouton('Nouvelle manche'));
    fireEvent.click(bouton('Passer'));
    expect(screen.getByText("Tu passes. L'IA mise.")).toBeTruthy();
  });

  it("garde le style de l'IA jusqu'à la fin de la manche", () => {
    // 9 couches observées : la 10e fait basculer l'IA, mais seulement pour la manche suivante
    preparer('dame-coeur', 'roi-pique');
    rendreAvecCasino(<Bluff />, { sauvegarde: { historique: historiqueDeCouches(9) } });
    fireEvent.click(bouton('Nouvelle manche'));
    fireEvent.click(bouton('Passer'));
    expect(screen.getByText("Style de l'IA : équilibre")).toBeTruthy();
    fireEvent.click(bouton('Se coucher'));
    expect(screen.getByText("Style de l'IA : bluffe plus")).toBeTruthy();
  });

  it('affiche le coach après la 5e manche de la visite, pas avant', () => {
    // Chaque manche : les deux joueurs passent (0.9 : le valet de l'IA ne bluffe pas)
    preparer('roi-coeur', 'valet-pique', 0.9);
    rendreAvecCasino(<Bluff />);
    const coach = screen.getByRole('region', { name: 'Coach' });
    for (let manche = 1; manche <= 5; manche++) {
      expect(coach.textContent).toBe('');
      fireEvent.click(bouton('Nouvelle manche'));
      fireEvent.click(bouton('Passer'));
    }
    expect(coach.textContent).toContain("J'ai vu 0 réponses à mes mises. Encore 10");
    fireEvent.click(bouton('Nouvelle manche'));
    expect(coach.textContent).toBe('');
  });

  it('raconte une séquence complète', () => {
    expect(
      recit([
        { acteur: 'joueur', action: 'passer' },
        { acteur: 'ia', action: 'miser' },
        { acteur: 'joueur', action: 'suivre' },
      ]),
    ).toBe("Tu passes. L'IA mise. Tu suis.");
  });
});
