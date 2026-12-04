import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FicheMusee from './FicheMusee';
import { MUSEES } from './musees';

const louvre = MUSEES.find((m) => m.id === 'louvre')!;

describe('<FicheMusee />', () => {
  afterEach(cleanup);

  it('présente le musée, son lieu, son continent, sans frise de dates', () => {
    render(<FicheMusee musee={louvre} onFermer={vi.fn()} />);
    const fiche = screen.getByRole('dialog', { name: 'Musée du Louvre' });
    expect(within(fiche).getByText(/Paris, France/)).toBeTruthy();
    expect(within(fiche).getByText('Europe')).toBeTruthy();
    expect(within(fiche).getByText(/Joconde/)).toBeTruthy();
    expect(within(fiche).queryByText('Quelques dates')).toBeNull();
    expect(within(fiche).queryByRole('listitem')).toBeNull();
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

  it('propose d’entrer dans le musée quand son intérieur est visitable', () => {
    render(
      <MemoryRouter>
        <FicheMusee musee={louvre} onFermer={vi.fn()} lienEntree="/musee/louvre" />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /Visiter le musée en 3D/ }).getAttribute('href')).toBe('/musee/louvre');
  });

  it('ne propose pas d’entrer sinon', () => {
    render(<FicheMusee musee={louvre} onFermer={vi.fn()} />);
    expect(screen.queryByRole('link', { name: /Visiter le musée en 3D/ })).toBeNull();
  });

  it('laisse la page animer l’entrée quand elle le demande', () => {
    const onEntrer = vi.fn();
    render(
      <MemoryRouter>
        <FicheMusee musee={louvre} onFermer={vi.fn()} lienEntree="/musee/louvre" onEntrer={onEntrer} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('link', { name: /Visiter le musée en 3D/ }));
    expect(onEntrer).toHaveBeenCalled();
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
