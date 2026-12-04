import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nomCarte, paquetComplet } from '../../commun/cartes';
import { hasardCrypto } from '../../commun/hasard';
import { BONNETEAU_DUREE_NOIR_MS, BONNETEAU_SIMULATIONS } from '../../economie.config';
import { REGLES_JEUX } from '../../regles-jeux';
import { lireSauvegarde } from '../../sauvegarde/stockage';
import { rendreAvecCasino } from '../../test/rendreAvecCasino';
import type { ResumeManche } from '../../types';
import Bonneteau from './Bonneteau';
import { type Gobelet, placer } from './bonneteau.regles';
import { simuler } from './bonneteau.simulation';

// La position de la carte est choisie par chaque test : seul le placement (qui tire au hasard) est remplacé
vi.mock('./bonneteau.regles', async (importOriginal) => {
  const original = await importOriginal<typeof import('./bonneteau.regles')>();
  return { ...original, placer: vi.fn() };
});

// Les chiffres de la simulation sont choisis par chaque test
vi.mock('./bonneteau.simulation', () => ({ simuler: vi.fn() }));

const CARTE = paquetComplet()[0];
const NOM_CARTE = new RegExp(nomCarte(CARTE));
const NOMS_CARTES = /de pique|de cœur|de carreau|de trèfle/;

function avecCarteSous(position: Gobelet) {
  vi.mocked(placer).mockImplementation((mise) => ({
    carte: CARTE,
    position,
    mise,
    aDouble: false,
    choix: null,
    souleve: null,
    decision: null,
    statut: 'choix',
    gagne: null,
    gain: 0,
  }));
}

const bouton = (nom: string) => screen.getByRole<HTMLButtonElement>('button', { name: nom });
const gobelets = () => screen.getAllByRole<HTMLButtonElement>('button', { name: /^Gobelet/ });

function rendre(solde = 100) {
  return rendreAvecCasino(<Bonneteau />, { sauvegarde: { solde } });
}

/** Mise de 5, carte sous le gobelet 3, lumière éteinte puis rallumée : phase de choix. */
function jusquAuChoix(solde = 100) {
  avecCarteSous(2);
  const rendu = rendre(solde);
  fireEvent.click(bouton('Jouer'));
  fireEvent.click(bouton('Éteindre la lumière'));
  act(() => vi.advanceTimersByTime(BONNETEAU_DUREE_NOIR_MS));
  return rendu;
}

const mancheBonneteau = (decision: 'garder' | 'changer', gagne: boolean): ResumeManche => ({
  mise: 5,
  gain: gagne ? 10 : 0,
  decisions: { decision, gagne, aDouble: false },
  termineeLe: '2026-12-04T20:00:00.000Z',
});

function rendreAvecHistorique(bonneteau: ResumeManche[]) {
  avecCarteSous(2);
  return rendreAvecCasino(<Bonneteau />, { sauvegarde: { solde: 100, historique: { bonneteau } } });
}

/** Une manche complète : gobelet 1 choisi (la carte est sous le 3), puis « Garder » (perdu) ou « Changer » (gagné). */
function jouerManche(decision: 'Garder' | 'Changer') {
  fireEvent.click(bouton('Jouer'));
  fireEvent.click(bouton('Éteindre la lumière'));
  act(() => vi.advanceTimersByTime(BONNETEAU_DUREE_NOIR_MS));
  fireEvent.click(bouton('Gobelet 1'));
  fireEvent.click(bouton(decision));
}

const coach = () => screen.getByRole('region', { name: 'Coach' });
const boutonSimuler = () => screen.getByRole<HTMLButtonElement>('button', { name: /^Simuler 1\s000 parties$/ });

describe('<Bonneteau />', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('enchaîne mise, carte, noir, choix, décision, et crédite 2 × la mise en cas de victoire', () => {
    avecCarteSous(2);
    rendre();
    fireEvent.click(bouton('Jouer'));
    expect(lireSauvegarde().solde).toBe(95);
    expect(screen.getByRole('img', { name: NOM_CARTE })).toBeTruthy();

    fireEvent.click(bouton('Éteindre la lumière'));
    expect(screen.getByText('Lumière éteinte…')).toBeTruthy();
    act(() => vi.advanceTimersByTime(BONNETEAU_DUREE_NOIR_MS));
    expect(document.activeElement).toBe(bouton('Gobelet 1'));

    fireEvent.click(bouton('Gobelet 1'));
    expect(screen.getByText(/Le gobelet 2 est vide/)).toBeTruthy();
    expect(document.activeElement).toBe(bouton('Garder'));

    fireEvent.click(bouton('Changer'));
    expect(lireSauvegarde().solde).toBe(105);
    expect(screen.getByText(/Gagné ! La carte était sous le gobelet 3 : tu remportes 10 tokens/)).toBeTruthy();
    expect(screen.getByRole('img', { name: NOM_CARTE })).toBeTruthy();
    expect(lireSauvegarde().historique.bonneteau).toEqual([
      expect.objectContaining({ mise: 5, gain: 10, decisions: { decision: 'changer', gagne: true, aDouble: false } }),
    ]);
  });

  it('perd la mise en gardant un mauvais premier choix', () => {
    jusquAuChoix();
    fireEvent.click(bouton('Gobelet 1'));
    fireEvent.click(bouton('Garder'));
    expect(lireSauvegarde().solde).toBe(95);
    expect(screen.getByText(/Perdu : la carte était sous le gobelet 3/)).toBeTruthy();
    expect(lireSauvegarde().historique.bonneteau).toEqual([
      expect.objectContaining({ mise: 5, gain: 0, decisions: { decision: 'garder', gagne: false, aDouble: false } }),
    ]);
  });

  it('ne montre ni la carte ni la position pendant le choix et la décision', () => {
    jusquAuChoix();
    expect(screen.queryByRole('img', { name: NOMS_CARTES })).toBeNull();
    expect(gobelets().map((g) => g.getAttribute('aria-label') ?? g.textContent)).toEqual([
      'Gobelet 1',
      'Gobelet 2',
      'Gobelet 3',
    ]);

    fireEvent.click(bouton('Gobelet 1'));
    expect(screen.queryByRole('img', { name: NOMS_CARTES })).toBeNull();
    expect(gobelets()).toHaveLength(3);
  });

  it('désactive les gobelets pendant le noir', () => {
    avecCarteSous(2);
    rendre();
    fireEvent.click(bouton('Jouer'));
    fireEvent.click(bouton('Éteindre la lumière'));
    expect(gobelets().every((g) => g.disabled)).toBe(true);
  });

  it('ne soulève qu’un gobelet malgré un double clic', () => {
    jusquAuChoix();
    const premier = bouton('Gobelet 1');
    act(() => {
      fireEvent.click(premier);
      fireEvent.click(premier);
    });
    expect(screen.getAllByText('Vide')).toHaveLength(1);
  });

  it('un double clic sur « Jouer » ne débite qu’une fois', () => {
    avecCarteSous(0);
    rendre();
    const jouer = bouton('Jouer');
    act(() => {
      fireEvent.click(jouer);
      fireEvent.click(jouer);
    });
    expect(lireSauvegarde().solde).toBe(95);
  });

  it('annule le minuteur du noir au démontage', () => {
    avecCarteSous(2);
    const { unmount } = rendre();
    fireEvent.click(bouton('Jouer'));
    const poser = vi.spyOn(globalThis, 'setTimeout');
    const annuler = vi.spyOn(globalThis, 'clearTimeout');
    fireEvent.click(bouton('Éteindre la lumière'));
    const noir = poser.mock.results.find((_, i) => poser.mock.calls[i][1] === BONNETEAU_DUREE_NOIR_MS)?.value;
    expect(noir).toBeDefined();

    unmount();
    expect(annuler).toHaveBeenCalledWith(noir);
    expect(() => vi.runAllTimers()).not.toThrow();
  });

  it('double la mise une seule fois, et la victoire rapporte 2 × la mise doublée', () => {
    jusquAuChoix();
    fireEvent.click(bouton('Gobelet 1'));
    fireEvent.click(bouton('Doubler la mise'));
    expect(lireSauvegarde().solde).toBe(90);
    expect(screen.getByText('Mise engagée : 10 tokens')).toBeTruthy();
    expect(bouton('Doubler la mise').disabled).toBe(true);

    fireEvent.click(bouton('Changer'));
    expect(lireSauvegarde().solde).toBe(110);
    expect(lireSauvegarde().historique.bonneteau?.[0]).toMatchObject({
      mise: 10,
      gain: 20,
      decisions: { aDouble: true },
    });
  });

  it('désactive « Doubler la mise » si le solde ne couvre pas une seconde mise', () => {
    jusquAuChoix(8);
    fireEvent.click(bouton('Gobelet 1'));
    const doubler = bouton('Doubler la mise');
    expect(doubler.disabled).toBe(true);
    expect(doubler.getAttribute('aria-describedby')).toBeTruthy();
    expect(screen.getByText('Pas assez de tokens pour doubler')).toBeTruthy();
  });

  it('« Nouvelle partie » revient au choix de la mise', () => {
    jusquAuChoix();
    fireEvent.click(bouton('Gobelet 1'));
    fireEvent.click(bouton('Changer'));
    fireEvent.click(bouton('Nouvelle partie'));
    expect(document.activeElement).toBe(bouton('Jouer'));
  });

  it('propose les règles du jeu', () => {
    rendre();
    // la modale est dans le DOM même fermée : son texte prouve que le bouton ouvre les règles de ce jeu
    expect(bouton('Règles')).toBeTruthy();
    expect(screen.getByText(REGLES_JEUX.bonneteau.but)).toBeTruthy();
  });

  it("affiche l'alerte après 4 « garder » de suite", () => {
    rendreAvecHistorique([
      mancheBonneteau('garder', false),
      mancheBonneteau('garder', true),
      mancheBonneteau('garder', false),
    ]);
    jouerManche('Garder');
    expect(coach().textContent).toMatch(/Tu as gardé ton gobelet 4 fois de suite\. Garder ne gagne qu'une fois sur 3/);

    fireEvent.click(bouton('Nouvelle partie'));
    expect(coach().textContent).toBe('');
  });

  it('affiche le bilan après la 5e manche de la visite', () => {
    // historique au plafond de 50 manches : seul le compte des manches de la visite déclenche le bilan
    rendreAvecHistorique(Array.from({ length: 50 }, () => mancheBonneteau('changer', true)));
    for (let i = 0; i < 4; i++) {
      jouerManche('Changer');
      expect(coach().textContent).toBe('');
      fireEvent.click(bouton('Nouvelle partie'));
    }
    jouerManche('Changer');
    expect(coach().textContent).toMatch(
      /En changeant : 50 victoires sur 50 \(100\u00a0%\)\. En gardant : pas encore joué\./,
    );
  });

  it("affiche l'histogramme après « Simuler 1 000 parties », et le remplace au second clic", () => {
    vi.mocked(simuler)
      .mockReturnValueOnce({ parties: 1000, victoiresGarder: 334, victoiresChanger: 666 })
      .mockReturnValueOnce({ parties: 1000, victoiresGarder: 320, victoiresChanger: 680 });
    jusquAuChoix();
    expect(screen.queryByRole('figure')).toBeNull();

    // disponible pendant une partie, gratuit, et sans voler le focus des gobelets
    fireEvent.click(boutonSimuler());
    expect(simuler).toHaveBeenCalledWith(BONNETEAU_SIMULATIONS, hasardCrypto);
    expect(screen.getByRole('figure').textContent).toMatch(/Victoires : 666 \(67\u00a0%\)/);
    expect(lireSauvegarde().solde).toBe(95);

    fireEvent.click(boutonSimuler());
    expect(screen.getAllByRole('figure')).toHaveLength(1);
    expect(screen.getByRole('figure').textContent).toMatch(/Victoires : 680 \(68\u00a0%\)/);
    expect(screen.getByRole('figure').textContent).not.toContain('666');
  });
});
