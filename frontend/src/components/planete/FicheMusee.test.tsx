import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FicheMusee from './FicheMusee';
import { MUSEES } from './musees';

const louvre = MUSEES.find((m) => m.id === 'louvre')!;

describe('<FicheMusee />', () => {
  afterEach(cleanup);

  it('présente le musée, son lieu, son continent et ses dates', () => {
    render(<FicheMusee musee={louvre} onFermer={vi.fn()} />);
    const fiche = screen.getByRole('dialog', { name: 'Musée du Louvre' });
    expect(within(fiche).getByText(/Paris, France/)).toBeTruthy();
    expect(within(fiche).getByText('Europe')).toBeTruthy();
    expect(within(fiche).getByText(/Joconde/)).toBeTruthy();
    const dates = within(fiche).getAllByRole('listitem');
    expect(dates).toHaveLength(louvre.dates.length);
    expect(dates[0].textContent).toContain('1793');
  });

  it('prend le focus à l’ouverture', () => {
    render(<FicheMusee musee={louvre} onFermer={vi.fn()} />);
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('se ferme avec le bouton ou la touche Échap', () => {
    const onFermer = vi.fn();
    render(<FicheMusee musee={louvre} onFermer={onFermer} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer la fiche' }));
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onFermer).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onFermer).toHaveBeenCalledTimes(2);
  });

  it('affiche le contenu ajouté sous la présentation', () => {
    render(
      <FicheMusee musee={louvre} onFermer={vi.fn()}>
        <p>contenu ajouté</p>
      </FicheMusee>,
    );
    expect(within(screen.getByRole('dialog')).getByText('contenu ajouté')).toBeTruthy();
  });
});
