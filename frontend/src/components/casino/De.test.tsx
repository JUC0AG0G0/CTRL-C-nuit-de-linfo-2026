import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import De, { POINTS } from './De';

describe('<De />', () => {
  afterEach(cleanup);

  it('annonce sa valeur et dessine autant de points', () => {
    const { container } = render(<De valeur={5} />);
    expect(screen.getByRole('img', { name: 'Dé : 5' })).toBeTruthy();
    expect(container.querySelectorAll('[data-point]')).toHaveLength(5);
  });

  it('annonce « Dé caché » sans rien révéler', () => {
    const { container } = render(<De valeur={6} cache />);
    expect(screen.getByRole('img', { name: 'Dé caché' })).toBeTruthy();
    expect(container.querySelectorAll('[data-point]')).toHaveLength(0);
  });

  it('est caché sans valeur', () => {
    render(<De />);
    expect(screen.getByRole('img', { name: 'Dé caché' })).toBeTruthy();
  });

  it('place autant de points que la valeur de chaque face', () => {
    for (let valeur = 1; valeur <= 6; valeur++) expect(POINTS[valeur]).toHaveLength(valeur);
  });
});
