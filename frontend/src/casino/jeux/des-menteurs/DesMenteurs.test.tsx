import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasardCrypto } from '../../commun/hasard';
import { REGLES_JEUX } from '../../regles-jeux';
import { useCasino } from '../../sauvegarde/CasinoContext';
import { lireSauvegarde } from '../../sauvegarde/stockage';
import { rendreAvecCasino } from '../../test/rendreAvecCasino';
import DesMenteurs from './DesMenteurs';
import { decisionIa } from './des.ia';

// Les dés et le premier joueur sont fixés : `entier` renvoie 0 (dé = 1, le joueur commence) sauf avis contraire
vi.mock('../../commun/hasard', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../commun/hasard')>();
  return { ...original, hasardCrypto: { entier: vi.fn(), reel: vi.fn() } };
});

// Les réponses de l'IA sont choisies par chaque test
vi.mock('./des.ia', () => ({ decisionIa: vi.fn() }));

/** Tous les dés montrent 1 : « au moins 1 dé montre 6 » est toujours fausse. */
const SIX_FAUX = { type: 'annoncer', annonce: { quantite: 1, valeur: 6 } } as const;

const bouton = (nom: string) => screen.getByRole('button', { name: nom });
const desIa = () => within(screen.getByRole('group', { name: "Dés de l'IA" })).getAllByRole('img');
const coach = () => screen.getByRole('region', { name: 'Coach' });
const choisir = (etiquette: string, valeur: number) =>
  fireEvent.change(screen.getByLabelText(etiquette), { target: { value: String(valeur) } });

/** L'IA commence et ouvre avec `annonce` ; les dés suivent `des` (valeur − 1 par appel), puis montrent tous 1. */
function iaOuvre(annonce: { quantite: number; valeur: number }, ...des: number[]) {
  const entier = vi.mocked(hasardCrypto.entier).mockReturnValueOnce(1);
  for (const de of des) entier.mockReturnValueOnce(de - 1);
  vi.mocked(decisionIa).mockReturnValueOnce({ type: 'annoncer', annonce });
}

function commencer(solde = 100) {
  rendreAvecCasino(<DesMenteurs />, { sauvegarde: { solde } });
  fireEvent.click(bouton('Jouer'));
}

/** Fait changer le solde, donc redessiner la table, sans toucher à la partie. */
function Pourboire() {
  const { crediter } = useCasino();
  return (
    <button type="button" onClick={() => crediter(1)}>
      Pourboire
    </button>
  );
}

describe('<DesMenteurs />', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(hasardCrypto.entier).mockReturnValue(0);
    vi.mocked(decisionIa).mockReturnValue(SIX_FAUX);
  });
  afterEach(() => {
    cleanup();
    vi.mocked(hasardCrypto.entier).mockReset();
    vi.mocked(decisionIa).mockReset();
  });

  it('propose les règles du jeu', () => {
    rendreAvecCasino(<DesMenteurs />);
    // La modale est dans le DOM même fermée : son texte prouve que le bouton ouvre les règles de ce jeu
    expect(bouton('Règles')).toBeTruthy();
    expect(screen.getByText(REGLES_JEUX['des-menteurs'].but)).toBeTruthy();
  });

  it("une partie complète : le joueur accuse à raison jusqu'à la victoire et reçoit 2 × la mise", () => {
    commencer(); // mise par défaut : MISE_MIN = 5
    expect(lireSauvegarde().solde).toBe(95);
    expect(screen.getByText("À toi d'ouvrir : fais la première annonce.")).toBeTruthy();

    // Le joueur ouvre (1, 1), l'IA surenchérit (1, 6) : fausse
    fireEvent.click(bouton('Annoncer'));
    for (let restants = 4; restants >= 0; restants--) {
      expect(screen.getByText("L'IA annonce : au moins 1 dé montre 6")).toBeTruthy();
      fireEvent.click(bouton('Menteur !'));
      expect(screen.getByText(/Aucun dé ne montre 6 : l'annonce était fausse\. L'IA perd un dé\./)).toBeTruthy();
      expect(screen.getByText(`Il reste ${restants} dé${restants > 1 ? 's' : ''} à l'IA.`)).toBeTruthy();
      // Perdante, l'IA rouvre la manche suivante aussitôt
      if (restants > 0) fireEvent.click(bouton('Manche suivante'));
    }

    expect(screen.getByText(/Tu as gagné la partie ! Tu remportes 10 tokens\./)).toBeTruthy();
    const sauvegarde = lireSauvegarde();
    expect(sauvegarde.solde).toBe(105);
    expect(sauvegarde.historique['des-menteurs']?.[0]).toMatchObject({
      mise: 5,
      gain: 10,
      decisions: { manches: 5, gagnant: 'joueur' },
    });

    fireEvent.click(bouton('Nouvelle partie'));
    expect(bouton('Jouer')).toBeTruthy();
  });

  it("perd la mise quand l'IA démasque chaque bluff", () => {
    vi.mocked(decisionIa).mockReturnValue({ type: 'menteur' });
    commencer();
    for (let manche = 0; manche < 5; manche++) {
      // Perdant, le joueur rouvre chaque manche avec (1, 6) : fausse
      choisir('Valeur', 6);
      fireEvent.click(bouton('Annoncer'));
      expect(screen.getByText(/L'IA crie « Menteur ! »/)).toBeTruthy();
      if (manche < 4) fireEvent.click(bouton('Manche suivante'));
    }
    expect(screen.getByText(/L'IA a gagné la partie : ta mise de 5 tokens est perdue\./)).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(95);
    expect(lireSauvegarde().historique['des-menteurs']?.[0]).toMatchObject({ gain: 0, decisions: { gagnant: 'ia' } });
  });

  it.each([
    { cas: 'plusieurs dés', premierDe: 0, valeur: 1, attendu: /10 dés montrent 1 : l'annonce était vraie\. L'IA perd un dé\./ },
    { cas: 'un seul dé', premierDe: 5, valeur: 6, attendu: /1 dé montre 6 : l'annonce était vraie\. L'IA perd un dé\./ },
  ])("l'IA perd un dé quand elle accuse une annonce vraie ($cas)", ({ premierDe, valeur, attendu }) => {
    vi.mocked(decisionIa).mockReturnValue({ type: 'menteur' });
    // Le joueur commence, puis son premier dé ; tous les autres dés montrent 1
    vi.mocked(hasardCrypto.entier).mockReturnValueOnce(0).mockReturnValueOnce(premierDe);
    commencer();
    choisir('Valeur', valeur);
    fireEvent.click(bouton('Annoncer'));
    expect(screen.getByText(attendu)).toBeTruthy();
  });

  it("l'IA ouvre aussitôt quand elle commence", () => {
    vi.mocked(hasardCrypto.entier).mockReturnValueOnce(1);
    commencer();
    expect(decisionIa).toHaveBeenCalledTimes(1);
    expect(screen.getByText("L'IA annonce : au moins 1 dé montre 6")).toBeTruthy();
  });

  it("l'IA répond dans le même clic que l'annonce du joueur", () => {
    vi.mocked(decisionIa).mockReturnValue({ type: 'annoncer', annonce: { quantite: 3, valeur: 5 } });
    commencer();
    choisir('Quantité', 3);
    choisir('Valeur', 4);
    fireEvent.click(bouton('Annoncer'));
    expect(decisionIa).toHaveBeenCalledTimes(1);
    expect(vi.mocked(decisionIa).mock.calls[0][0].annonce).toEqual({ quantite: 3, valeur: 4 });
    expect(screen.getByText("L'IA annonce : au moins 3 dés montrent 5")).toBeTruthy();
  });

  it("désactive « Annoncer » pour une annonce qui n'est pas une surenchère", () => {
    commencer();
    fireEvent.click(bouton('Annoncer'));
    // Face à (1, 6), la proposition par défaut est la plus petite surenchère : (2, 1)
    expect(screen.getByLabelText<HTMLSelectElement>('Quantité').value).toBe('2');
    expect(bouton('Annoncer').hasAttribute('disabled')).toBe(false);
    choisir('Quantité', 1);
    expect(bouton('Annoncer').hasAttribute('disabled')).toBe(true);
    fireEvent.click(bouton('Annoncer'));
    expect(decisionIa).toHaveBeenCalledTimes(1);
  });

  it('garde le choix du joueur quand la table se redessine', () => {
    rendreAvecCasino(
      <>
        <DesMenteurs />
        <Pourboire />
      </>,
    );
    fireEvent.click(bouton('Jouer'));
    choisir('Valeur', 4);
    fireEvent.click(bouton('Pourboire'));
    expect(screen.getByLabelText<HTMLSelectElement>('Valeur').value).toBe('4');
  });

  it('désactive « Menteur ! » sans annonce', () => {
    commencer();
    expect(bouton('Menteur !').hasAttribute('disabled')).toBe(true);
  });

  it("n'expose pas les dés de l'IA pendant la manche", () => {
    vi.mocked(hasardCrypto.entier).mockReturnValueOnce(0).mockReturnValue(4);
    commencer();
    expect(desIa().map((de) => de.getAttribute('aria-label'))).toEqual(Array(5).fill('Dé caché'));
    expect(within(screen.getByRole('group', { name: 'Tes dés' })).getAllByRole('img', { name: 'Dé : 5' })).toHaveLength(5);

    // Révélés après « Menteur ! », tels qu'ils étaient avant la perte d'un dé
    fireEvent.click(bouton('Annoncer'));
    fireEvent.click(bouton('Menteur !'));
    expect(desIa().map((de) => de.getAttribute('aria-label'))).toEqual(Array(5).fill('Dé : 5'));
  });

  it('un double clic sur « Menteur ! » ne joue qu\'une fois', () => {
    commencer();
    fireEvent.click(bouton('Annoncer'));
    const menteur = bouton('Menteur !');
    // Les deux clics avant le re-rendu : le second voit encore le bouton actif
    act(() => {
      fireEvent.click(menteur);
      fireEvent.click(menteur);
    });
    expect(screen.getByText("Il reste 4 dés à l'IA.")).toBeTruthy();
    expect(screen.getByText('Il te reste 5 dés.')).toBeTruthy();
  });

  it('un double clic sur « Annoncer » ne fait répondre l\'IA qu\'une fois', () => {
    commencer();
    const annoncer = bouton('Annoncer');
    act(() => {
      fireEvent.click(annoncer);
      fireEvent.click(annoncer);
    });
    expect(decisionIa).toHaveBeenCalledTimes(1);
  });

  it('ne lance pas de partie sans solde suffisant', () => {
    commencer(3);
    expect(bouton('Jouer').hasAttribute('disabled')).toBe(true);
    expect(lireSauvegarde().solde).toBe(3);
  });

  // getByText compare le texte du DOM après normalisation des espaces : l'espace insécable de « 60 % » y devient simple
  describe('indice', () => {
    it("débite 1 token et affiche la probabilité que l'annonce de l'IA soit vraie", () => {
      iaOuvre({ quantite: 1, valeur: 6 });
      commencer();
      expect(screen.queryByText(/Probabilité que l'annonce soit vraie/)).toBeNull();
      fireEvent.click(bouton('Indice (1 token)'));
      expect(lireSauvegarde().solde).toBe(94);
      // Aucun 6 chez le joueur : il faut un 6 parmi les 5 dés de l'IA, 1 − (5/6)^5 ≈ 60 %
      expect(screen.getByText("Probabilité que l'annonce soit vraie, vu tes dés : 60 %")).toBeTruthy();
      expect(bouton('Indice (1 token)').hasAttribute('disabled')).toBe(true);
      expect(screen.getByText('Indice déjà payé pour cette annonce.')).toBeTruthy();
    });

    it("un double clic sur « Indice » ne débite qu'une fois", () => {
      iaOuvre({ quantite: 1, valeur: 6 });
      commencer();
      const indice = bouton('Indice (1 token)');
      act(() => {
        fireEvent.click(indice);
        fireEvent.click(indice);
      });
      expect(lireSauvegarde().solde).toBe(94);
    });

    it("une nouvelle annonce de l'IA efface l'indice, qui redevient payant", () => {
      iaOuvre({ quantite: 1, valeur: 6 });
      vi.mocked(decisionIa).mockReturnValueOnce({ type: 'annoncer', annonce: { quantite: 3, valeur: 2 } });
      commencer();
      fireEvent.click(bouton('Indice (1 token)'));
      fireEvent.click(bouton('Annoncer')); // (2, 1), l'IA surenchérit (3, 2)
      expect(screen.getByText("L'IA annonce : au moins 3 dés montrent 2")).toBeTruthy();
      expect(screen.queryByText(/Probabilité que l'annonce soit vraie/)).toBeNull();
      fireEvent.click(bouton('Indice (1 token)'));
      expect(lireSauvegarde().solde).toBe(93);
      expect(screen.getByText(/Probabilité que l'annonce soit vraie, vu tes dés : \d+ %/)).toBeTruthy();
    });

    it("est désactivé sans annonce de l'IA, avec la raison", () => {
      commencer();
      expect(bouton('Indice (1 token)').hasAttribute('disabled')).toBe(true);
      expect(screen.getByText("Il faut une annonce de l'IA pour demander un indice.")).toBeTruthy();
    });

    it('est désactivé avec un solde de 0, avec la raison', () => {
      iaOuvre({ quantite: 1, valeur: 6 });
      commencer(5); // toute la réserve est misée
      expect(bouton('Indice (1 token)').hasAttribute('disabled')).toBe(true);
      expect(screen.getByText("Il te faut 1 token pour l'indice.")).toBeTruthy();
      fireEvent.click(bouton('Indice (1 token)'));
      expect(lireSauvegarde().solde).toBe(0);
    });

    it('affiche « 100 % » quand le joueur a déjà assez de dés', () => {
      iaOuvre({ quantite: 2, valeur: 3 }, 3, 3);
      commencer();
      fireEvent.click(bouton('Indice (1 token)'));
      expect(screen.getByText("Probabilité que l'annonce soit vraie, vu tes dés : 100 %")).toBeTruthy();
    });
  });

  describe('coach', () => {
    it("prévient après une accusation d'une annonce probable, calculée avec les dés d'avant", () => {
      iaOuvre({ quantite: 1, valeur: 1 });
      commencer();
      expect(coach().textContent).toBe('');
      fireEvent.click(bouton('Menteur !'));
      // Le joueur perd un dé, mais le coach compte les 5 qu'il avait en criant
      expect(screen.getByText('Il te reste 4 dés.')).toBeTruthy();
      expect(coach().textContent).toMatch(/alors que l'annonce avait 100\u00a0% de chances d'être vraie\. Tu avais déjà 5 dés montrant 1/);
    });

    it('prévient après une annonce improbable du joueur, puis se tait à son action suivante', () => {
      vi.mocked(decisionIa).mockReturnValue({ type: 'menteur' });
      commencer();
      choisir('Quantité', 3);
      choisir('Valeur', 6);
      fireEvent.click(bouton('Annoncer'));
      // Le message reste pendant la révélation qui suit la réponse de l'IA
      expect(screen.getByText(/L'IA crie « Menteur ! »/)).toBeTruthy();
      expect(coach().textContent).toMatch(/Ton annonce n'avait que \d+\u00a0% de chances .* au moins 3 dés montrant 6 sur 5\./);
      fireEvent.click(bouton('Manche suivante'));
      expect(coach().textContent).toBe('');
    });

    it('se tait après une annonce raisonnable', () => {
      commencer();
      fireEvent.click(bouton('Annoncer')); // (1, 1) : le joueur a déjà ses cinq 1
      expect(coach().textContent).toBe('');
    });
  });
});
