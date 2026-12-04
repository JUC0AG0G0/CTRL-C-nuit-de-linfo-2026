import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SEUIL_SECOURS, SOLDE_DEPART } from '../../casino/economie.config';
import { lireSauvegarde } from '../../casino/sauvegarde/stockage';
import { rendreAvecCasino } from '../../casino/test/rendreAvecCasino';
import BarreCasino from './BarreCasino';

describe('<BarreCasino />', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('affiche le solde et le remet à SOLDE_DEPART après confirmation', () => {
    rendreAvecCasino(<BarreCasino />, { sauvegarde: { solde: 42 } });
    expect(screen.getByText('42 tokens')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remettre à zéro' }));
    expect(screen.getByText('42 tokens')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tout effacer' }));

    expect(screen.getByText(`${SOLDE_DEPART} tokens`)).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART);
    expect(screen.getByRole('button', { name: 'Remettre à zéro' })).toBeTruthy();
  });

  it('garde le solde si on annule la remise à zéro', () => {
    rendreAvecCasino(<BarreCasino />, { sauvegarde: { solde: 42 } });
    fireEvent.click(screen.getByRole('button', { name: 'Remettre à zéro' }));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.getByText('42 tokens')).toBeTruthy();
    expect(lireSauvegarde().solde).toBe(42);
  });

  it('montre le lien Secours sous 5 tokens seulement', () => {
    rendreAvecCasino(<BarreCasino />, { sauvegarde: { solde: SEUIL_SECOURS } });
    expect(screen.queryByRole('link', { name: 'Regagner des tokens' })).toBeNull();
    cleanup();

    rendreAvecCasino(<BarreCasino />, { sauvegarde: { solde: SEUIL_SECOURS - 1 } });
    expect(screen.getByRole('link', { name: 'Regagner des tokens' }).getAttribute('href')).toBe('/secours');
  });

  it('mène à la boutique', () => {
    rendreAvecCasino(<BarreCasino />);
    expect(screen.getByRole('link', { name: 'Boutique' }).getAttribute('href')).toBe('/boutique');
  });
});
