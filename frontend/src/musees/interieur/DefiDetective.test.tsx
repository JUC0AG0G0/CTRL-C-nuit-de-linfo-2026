import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { OEUVRES_LOUVRE } from '../louvre/oeuvres';
import DefiDetective from './DefiDetective';
import { creerEnquete } from './data-detective';

const ENQUETE_LOUVRE = creerEnquete('louvre', OEUVRES_LOUVRE)!;

describe('<DefiDetective />', () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) { this.setAttribute('open', ''); },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) { this.removeAttribute('open'); },
    });
  });
  afterEach(cleanup);

  function ouvrirCatalogue() {
    render(<DefiDetective enquete={ENQUETE_LOUVRE} nomMusee="Le Louvre" />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le catalogue' }));
    return screen.getByRole('dialog', { name: 'Le numéro disparu' });
  }

  it('affiche le compteur, la règle et le catalogue comprenant la référence absente', () => {
    const dialog = ouvrirCatalogue();
    expect(screen.getByLabelText('9 œuvres recensées')).toBeTruthy();
    expect(within(dialog).getByRole('region', { name: 'Catalogue de référence' }).textContent).toContain(ENQUETE_LOUVRE.referenceCible);
    expect(within(dialog).getByText(new RegExp(`Inventaire : \\?`))).toBeTruthy();
    expect(ENQUETE_LOUVRE.catalogue).toHaveLength(10);
  });

  it('explique une fausse preuve sans changer le compteur, puis permet d’accepter la bonne correction', () => {
    const dialog = ouvrirCatalogue();
    const preuveFausse = ENQUETE_LOUVRE.catalogue.find(({ slug }) => slug !== ENQUETE_LOUVRE.cibleSlug)!.reference;
    fireEvent.change(within(dialog).getByLabelText('Référence à vérifier'), { target: { value: preuveFausse } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Accuser !' }));
    expect(within(dialog).getByRole('status').textContent).toContain('compteur reste inchangé');
    expect(screen.getByLabelText('9 œuvres recensées')).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText('Référence à vérifier'), { target: { value: ENQUETE_LOUVRE.referenceCible } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Accuser !' }));
    expect(within(dialog).getByRole('status').textContent).toContain('9 → 10');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Accepter la correction' }));
    expect(screen.getByLabelText('10 œuvres recensées')).toBeTruthy();
    expect(localStorage.getItem(ENQUETE_LOUVRE.cleStockage)).toContain('acceptee');
    expect(within(dialog).getByRole('region', { name: 'Décision enregistrée' }).textContent).toContain('correction acceptée');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Recommencer l’enquête' }));
    expect(screen.getByLabelText('9 œuvres recensées')).toBeTruthy();
    expect(localStorage.getItem(ENQUETE_LOUVRE.cleStockage)).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fermer l’enquête' }));
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('demande un motif avant de conserver une demande de vérification', () => {
    const dialog = ouvrirCatalogue();
    fireEvent.change(within(dialog).getByLabelText('Référence à vérifier'), { target: { value: ENQUETE_LOUVRE.referenceCible } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Accuser !' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Laisser à vérifier' }));
    expect(within(dialog).getByRole('status').textContent).toContain('Indique le motif');
    expect(localStorage.getItem(ENQUETE_LOUVRE.cleStockage)).toBeNull();

    fireEvent.change(within(dialog).getByLabelText(/Motif/), { target: { value: 'Je souhaite vérifier cette référence avant la correction.' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Laisser à vérifier' }));
    expect(localStorage.getItem(ENQUETE_LOUVRE.cleStockage)).toContain('Je souhaite vérifier cette référence avant la correction.');
    expect(screen.getByLabelText('9 œuvres recensées')).toBeTruthy();
    expect(within(dialog).getByRole('region', { name: 'Décision enregistrée' }).textContent).toContain('vérification demandée');
  });
});
