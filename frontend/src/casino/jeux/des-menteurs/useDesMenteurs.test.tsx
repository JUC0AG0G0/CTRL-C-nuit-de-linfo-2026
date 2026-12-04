import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasardCrypto } from '../../commun/hasard';
import { CasinoProvider } from '../../sauvegarde/CasinoContext';
import { ecrireSauvegarde, lireSauvegarde, sauvegardeNeuve } from '../../sauvegarde/stockage';
import { decisionIa } from './des.ia';
import { useDesMenteurs } from './useDesMenteurs';

// Tous les dés montrent 1 et le joueur commence ; l'IA annonce toujours (1, 6), qui est fausse
vi.mock('../../commun/hasard', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../commun/hasard')>();
  return { ...original, hasardCrypto: { entier: vi.fn(() => 0), reel: vi.fn() } };
});
vi.mock('./des.ia', () => ({ decisionIa: vi.fn(() => ({ type: 'annoncer', annonce: { quantite: 1, valeur: 6 } })) }));

function demarrer(solde = 100) {
  ecrireSauvegarde({ ...sauvegardeNeuve(), solde });
  const wrapper = ({ children }: { children: ReactNode }) => <CasinoProvider>{children}</CasinoProvider>;
  return renderHook(() => useDesMenteurs(), { wrapper }).result;
}

describe('useDesMenteurs', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.mocked(decisionIa).mockClear());

  it('ignore les actions hors de leur phase', () => {
    const des = demarrer();
    act(() => {
      des.current.annoncer({ quantite: 1, valeur: 2 });
      des.current.accuser();
      des.current.mancheSuivante();
      des.current.nouvellePartie();
      des.current.payerIndice();
    });
    expect(des.current.etat).toBeNull();
    expect(des.current.indice).toBeNull();
    expect(lireSauvegarde().solde).toBe(100);
    expect(des.current.premiereSurenchere).toBeNull();
    expect(des.current.annonceValide({ quantite: 1, valeur: 2 })).toBe(false);

    act(() => des.current.jouer(10));
    act(() => {
      des.current.jouer(10); // une partie est déjà en cours
      des.current.nouvellePartie(); // elle n'est pas finie
    });
    expect(lireSauvegarde().solde).toBe(90);
    expect(des.current.etat?.statut).toBe('en-cours');
  });

  it('ne joue pas si la mise ne peut pas être débitée', () => {
    const des = demarrer(3);
    act(() => des.current.jouer(5));
    expect(des.current.etat).toBeNull();
  });

  it('deux clics avant le re-rendu ne débitent, ne jouent et ne créditent qu’une fois', () => {
    const des = demarrer();
    act(() => {
      des.current.jouer(10);
      des.current.jouer(10);
    });
    expect(lireSauvegarde().solde).toBe(90);

    act(() => {
      des.current.annoncer({ quantite: 1, valeur: 1 });
      des.current.annoncer({ quantite: 1, valeur: 1 });
    });
    expect(decisionIa).toHaveBeenCalledTimes(1);

    for (let manche = 0; manche < 5; manche++) {
      act(() => {
        des.current.accuser();
        des.current.accuser();
      });
      expect(des.current.etat?.desIa).toHaveLength(4 - manche);
      act(() => {
        des.current.mancheSuivante();
        des.current.mancheSuivante();
      });
    }
    expect(des.current.etat).toMatchObject({ statut: 'terminee', gagnant: 'joueur', manches: 5 });
    expect(des.current.gain).toBe(20);
    expect(lireSauvegarde().solde).toBe(110);
    expect(lireSauvegarde().historique['des-menteurs']).toHaveLength(1);
  });

  it('propose la plus petite surenchère et valide les annonces', () => {
    const des = demarrer();
    act(() => des.current.jouer(10));
    expect(des.current.premiereSurenchere).toEqual({ quantite: 1, valeur: 1 });
    expect(des.current.annonceValide({ quantite: 11, valeur: 1 })).toBe(false);
    act(() => des.current.annoncer({ quantite: 1, valeur: 1 }));
    expect(des.current.premiereSurenchere).toEqual({ quantite: 2, valeur: 1 });
    expect(des.current.annonceValide({ quantite: 1, valeur: 5 })).toBe(false);
    expect(des.current.gain).toBeNull();
  });
});
