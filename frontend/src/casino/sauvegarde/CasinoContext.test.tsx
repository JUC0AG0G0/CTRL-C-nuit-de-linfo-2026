import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HISTORIQUE_MAX, PRIX_ENTREE_MUSEE, SOLDE_DEPART } from '../economie.config';
import { rendreAvecCasino } from '../test/rendreAvecCasino';
import { useCasino, type ValeurCasino } from './CasinoContext';
import { lireSauvegarde } from './stockage';

// La fusée (50 tokens) est rendue disponible pour tester le déblocage
vi.mock('../musees', async (importOriginal) => {
  const original = await importOriginal<typeof import('../musees')>();
  const MUSEES = original.MUSEES.map((m) => (m.slug === 'fusee' ? { ...m, disponible: true } : m));
  return { ...original, MUSEES, museeParSlug: (slug: string) => MUSEES.find((m) => m.slug === slug) };
});

// Expose la valeur du contexte au test
let casino: ValeurCasino;
function Sonde() {
  casino = useCasino();
  return <p>{casino.solde} tokens</p>;
}

describe('CasinoContext', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('démarre à SOLDE_DEPART et écrit chaque modification dans localStorage', () => {
    const { getByText } = rendreAvecCasino(<Sonde />);
    expect(getByText(`${SOLDE_DEPART} tokens`)).toBeDefined();
    act(() => casino.crediter(7));
    expect(getByText(`${SOLDE_DEPART + 7} tokens`)).toBeDefined();
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART + 7);
  });

  it('reprend la sauvegarde existante', () => {
    const { getByText } = rendreAvecCasino(<Sonde />, { sauvegarde: { solde: 42 } });
    expect(getByText('42 tokens')).toBeDefined();
  });

  it('debiter refuse un montant supérieur au solde ou négatif et ne modifie rien', () => {
    rendreAvecCasino(<Sonde />, { sauvegarde: { solde: 10 } });
    let resultats: boolean[] = [];
    act(() => {
      resultats = [casino.debiter(11), casino.debiter(-5)];
    });
    expect(resultats).toEqual([false, false]);
    expect(casino.solde).toBe(10);
    expect(lireSauvegarde().solde).toBe(10);
  });

  it('deux debiter(60) successifs avec 100 tokens : le second renvoie false', () => {
    rendreAvecCasino(<Sonde />);
    let premier = false;
    let second = true;
    act(() => {
      premier = casino.debiter(60);
      second = casino.debiter(60);
    });
    expect([premier, second]).toEqual([true, false]);
    expect(lireSauvegarde().solde).toBe(40);
  });

  it('crediter avec un jeu ajoute la manche datée et tronque à HISTORIQUE_MAX', () => {
    rendreAvecCasino(<Sonde />);
    act(() => {
      for (let i = 0; i <= HISTORIQUE_MAX; i++) {
        casino.crediter(1, 'blackjack', { mise: 5, gain: i, decisions: null });
      }
    });
    const manches = casino.historique.blackjack ?? [];
    expect(manches).toHaveLength(HISTORIQUE_MAX);
    expect(manches[0].gain).toBe(1);
    expect(manches.at(-1)?.gain).toBe(HISTORIQUE_MAX);
    expect(Number.isNaN(Date.parse(manches[0].termineeLe))).toBe(false);
    expect(casino.solde).toBe(SOLDE_DEPART + HISTORIQUE_MAX + 1);
  });

  it('debloquerMusee débite le prix une seule fois et refuse un musée indisponible ou déjà débloqué', () => {
    rendreAvecCasino(<Sonde />);
    let resultats: boolean[] = [];
    act(() => {
      resultats = [casino.debloquerMusee('fusee'), casino.debloquerMusee('fusee'), casino.debloquerMusee('des-menteurs')];
    });
    expect(resultats).toEqual([true, false, false]);
    expect(casino.museesDebloques).toEqual(['fusee']);
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART - PRIX_ENTREE_MUSEE.fusee);
  });

  it("debloquerMusee refuse si le solde ne suffit pas", () => {
    rendreAvecCasino(<Sonde />, { sauvegarde: { solde: PRIX_ENTREE_MUSEE.fusee - 1 } });
    let resultat = true;
    act(() => {
      resultat = casino.debloquerMusee('fusee');
    });
    expect(resultat).toBe(false);
    expect(casino.museesDebloques).toEqual([]);
  });

  it('ajouterCartes ajoute les nouvelles cartes et renvoie les doublons', () => {
    rendreAvecCasino(<Sonde />, { sauvegarde: { collection: ['as-pique'] } });
    let doublons: string[] = [];
    act(() => {
      doublons = casino.ajouterCartes(['as-pique', '2-coeur', '2-coeur']);
    });
    expect(doublons).toEqual(['as-pique', '2-coeur']);
    expect(casino.collection).toEqual(['as-pique', '2-coeur']);
    expect(lireSauvegarde().collection).toEqual(['as-pique', '2-coeur']);
  });

  it('recommencer remet une sauvegarde neuve', () => {
    rendreAvecCasino(<Sonde />, { sauvegarde: { solde: 3, museesDebloques: ['fusee'], collection: ['as-pique'] } });
    act(() => casino.recommencer());
    expect(casino.solde).toBe(SOLDE_DEPART);
    expect(casino.museesDebloques).toEqual([]);
    expect(lireSauvegarde().collection).toEqual([]);
  });

  it('useCasino lève une erreur hors de CasinoProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Sonde />)).toThrow(/CasinoProvider/);
  });
});
