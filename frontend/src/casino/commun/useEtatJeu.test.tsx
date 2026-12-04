import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useEtatJeu } from './useEtatJeu';

describe('useEtatJeu', () => {
  it("expose l'état initial", () => {
    const { result } = renderHook(() => useEtatJeu({ phase: 'mise' }));
    expect(result.current.etat).toEqual({ phase: 'mise' });
    expect(result.current.lire()).toEqual({ phase: 'mise' });
  });

  it('lire voit la valeur écrite avant le re-rendu', () => {
    const { result } = renderHook(() => useEtatJeu(0));
    let vu = -1;
    act(() => {
      result.current.ecrire(1);
      vu = result.current.lire();
    });
    expect(vu).toBe(1);
    expect(result.current.etat).toBe(1);
  });
});
