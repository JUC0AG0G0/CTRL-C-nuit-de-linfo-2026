import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MISE_MAX, MISE_MIN } from '../../casino/economie.config';
import SelecteurMise from './SelecteurMise';

function afficher(props: { valeur?: number; solde?: number; desactive?: boolean } = {}) {
  const onChange = vi.fn();
  render(
    <MemoryRouter>
      <SelecteurMise valeur={props.valeur ?? MISE_MIN} solde={props.solde ?? 100} desactive={props.desactive} onChange={onChange} />
    </MemoryRouter>,
  );
  return { onChange, champ: screen.queryByRole('spinbutton', { name: 'Mise' }) as HTMLInputElement | null };
}

function saisir(champ: HTMLInputElement, texte: string) {
  fireEvent.change(champ, { target: { value: texte } });
  fireEvent.blur(champ);
}

describe('<SelecteurMise />', () => {
  afterEach(cleanup);

  it('affiche la mise dans un champ étiqueté, borné par le solde', () => {
    const { champ } = afficher({ valeur: 10, solde: 30 });
    expect(champ?.value).toBe('10');
    expect(champ?.min).toBe(String(MISE_MIN));
    expect(champ?.max).toBe('30');
  });

  it('ramène 1000 à min(MISE_MAX, solde) et 0 à MISE_MIN', () => {
    const { onChange, champ } = afficher({ solde: 30 });
    saisir(champ!, '1000');
    expect(onChange).toHaveBeenLastCalledWith(30);
    saisir(champ!, '0');
    expect(onChange).toHaveBeenLastCalledWith(MISE_MIN);
  });

  it('plafonne à MISE_MAX quand le solde est plus grand', () => {
    const { onChange, champ } = afficher({ solde: 1000 });
    saisir(champ!, '1000');
    expect(onChange).toHaveBeenLastCalledWith(MISE_MAX);
  });

  it('ramène une saisie vide à MISE_MIN et arrondit une mise décimale', () => {
    const { onChange, champ } = afficher({ valeur: 20 });
    saisir(champ!, '');
    expect(onChange).toHaveBeenLastCalledWith(MISE_MIN);
    saisir(champ!, '12.7');
    expect(onChange).toHaveBeenLastCalledWith(12);
  });

  it('montre la saisie en cours, puis la mise du parent après la perte du focus', () => {
    const { champ } = afficher({ valeur: 10 });
    fireEvent.change(champ!, { target: { value: '4' } });
    expect(champ!.value).toBe('4');
    fireEvent.blur(champ!);
    expect(champ!.value).toBe('10');
  });

  it('change la mise par pas de MISE_MIN avec les boutons − et +', () => {
    const { onChange } = afficher({ valeur: 10, solde: 30 });
    fireEvent.click(screen.getByRole('button', { name: 'Augmenter la mise' }));
    expect(onChange).toHaveBeenLastCalledWith(10 + MISE_MIN);
    fireEvent.click(screen.getByRole('button', { name: 'Diminuer la mise' }));
    expect(onChange).toHaveBeenLastCalledWith(10 - MISE_MIN);
  });

  it('désactive − au minimum et + au maximum', () => {
    afficher({ valeur: MISE_MIN, solde: MISE_MIN });
    expect((screen.getByRole('button', { name: 'Diminuer la mise' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Augmenter la mise' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('désactive le champ et les boutons pendant une manche', () => {
    const { champ } = afficher({ valeur: 10, desactive: true });
    expect(champ!.disabled).toBe(true);
    for (const bouton of screen.getAllByRole('button')) expect((bouton as HTMLButtonElement).disabled).toBe(true);
  });

  it('remplace le champ par un message si solde < MISE_MIN', () => {
    const { champ } = afficher({ solde: MISE_MIN - 1 });
    expect(champ).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/Il te faut au moins 5 tokens pour miser/)).toBeTruthy();
  });

  it('le message de solde insuffisant mène au secours', () => {
    afficher({ solde: MISE_MIN - 1 });
    expect(screen.getByRole('link', { name: /secours/i }).getAttribute('href')).toBe('/secours');
  });
});
