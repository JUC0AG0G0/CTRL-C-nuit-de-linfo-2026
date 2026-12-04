import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SOLDE_DEPART } from '../../casino/economie.config';
import { lireSauvegarde } from '../../casino/sauvegarde/stockage';
import { rendreAvecCasino } from '../../casino/test/rendreAvecCasino';
import BarreCasino from './BarreCasino';

describe('<BarreCasino />', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('affiche le solde et le remet à SOLDE_DEPART après confirmation', () => {
    rendreAvecCasino(<BarreCasino />, { sauvegarde: { solde: 42 } });
    expect(screen.getByText('42 tokens')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Recommencer' }));
    expect(screen.getByText('42 tokens')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer la remise à zéro' }));

    expect(screen.getByText(`${SOLDE_DEPART} tokens`)).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART);
    expect(screen.getByRole('button', { name: 'Recommencer' })).toBeTruthy();
  });

  it('garde le solde si on annule la remise à zéro', () => {
    rendreAvecCasino(<BarreCasino />, { sauvegarde: { solde: 42 } });
    fireEvent.click(screen.getByRole('button', { name: 'Recommencer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.getByText('42 tokens')).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(42);
  });
});
