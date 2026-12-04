import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BONNETEAU_DUREE_NOIR_MS } from '../../economie.config';
import { CasinoProvider } from '../../sauvegarde/CasinoContext';
import { ecrireSauvegarde, lireSauvegarde, sauvegardeNeuve } from '../../sauvegarde/stockage';
import { useBonneteau } from './useBonneteau';

function demarrer(solde = 100) {
  ecrireSauvegarde({ ...sauvegardeNeuve(), solde });
  const wrapper = ({ children }: { children: ReactNode }) => <CasinoProvider>{children}</CasinoProvider>;
  return renderHook(() => useBonneteau(), { wrapper }).result;
}

describe('useBonneteau', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('ignore les actions hors de leur phase', () => {
    const bonneteau = demarrer();
    act(() => {
      bonneteau.current.eteindreLumiere();
      bonneteau.current.choisir(0);
      bonneteau.current.doubler();
      bonneteau.current.decider('garder');
    });
    expect(bonneteau.current.partie).toBeNull();
    expect(bonneteau.current.peutDoubler).toBe(false);

    act(() => bonneteau.current.jouer(5));
    act(() => {
      bonneteau.current.choisir(0); // la lumière est encore allumée
      bonneteau.current.decider('changer'); // aucun gobelet choisi
    });
    expect(bonneteau.current.partie).toMatchObject({ lumiere: 'allumee', regles: { statut: 'choix' } });
    expect(lireSauvegarde().historique.bonneteau).toBeUndefined();
  });

  it('ne joue pas si la mise ne peut pas être débitée', () => {
    const bonneteau = demarrer(2);
    act(() => bonneteau.current.jouer(5));
    expect(bonneteau.current.partie).toBeNull();
  });

  it('ne rallume pas une partie abandonnée pendant le noir', () => {
    const bonneteau = demarrer();
    act(() => bonneteau.current.jouer(5));
    act(() => bonneteau.current.eteindreLumiere());
    act(() => bonneteau.current.nouvellePartie());
    act(() => vi.advanceTimersByTime(BONNETEAU_DUREE_NOIR_MS));
    expect(bonneteau.current.partie).toBeNull();
  });

  it('ne crédite qu’une fois, même si on décide deux fois', () => {
    const bonneteau = demarrer();
    act(() => bonneteau.current.jouer(5));
    act(() => bonneteau.current.eteindreLumiere());
    act(() => vi.advanceTimersByTime(BONNETEAU_DUREE_NOIR_MS));
    act(() => bonneteau.current.choisir(0));
    act(() => {
      bonneteau.current.decider('garder');
      bonneteau.current.decider('changer');
    });
    expect(lireSauvegarde().historique.bonneteau).toHaveLength(1);
    expect(bonneteau.current.partie?.regles.decision).toBe('garder');
  });
});
