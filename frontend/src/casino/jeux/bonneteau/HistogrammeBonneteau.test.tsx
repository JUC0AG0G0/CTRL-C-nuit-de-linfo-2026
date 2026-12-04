import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import HistogrammeBonneteau from './HistogrammeBonneteau';

describe('<HistogrammeBonneteau />', () => {
  afterEach(cleanup);

  it('HistogrammeBonneteau écrit les deux résultats en texte', () => {
    render(<HistogrammeBonneteau resultat={{ parties: 1000, victoiresGarder: 334, victoiresChanger: 666 }} />);
    const figure = screen.getByRole('figure', { name: /^1\s000 parties simulées$/ });
    // les barres sont décoratives : le nom et les chiffres de chaque stratégie sont écrits en clair
    expect(figure.textContent).toMatch(/Garder\s*Victoires : 334 \(33 %\)/);
    expect(figure.textContent).toMatch(/Changer\s*Victoires : 666 \(67 %\)/);
    expect(figure.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2);
  });

  it('dessine des barres vides, sans NaN, pour 0 partie', () => {
    render(<HistogrammeBonneteau resultat={{ parties: 0, victoiresGarder: 0, victoiresChanger: 0 }} />);
    expect(screen.getByRole('figure').innerHTML).not.toContain('NaN');
  });
});
