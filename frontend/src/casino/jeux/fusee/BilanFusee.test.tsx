import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import BilanFusee from './BilanFusee';

describe('<BilanFusee />', () => {
  afterEach(cleanup);

  const points = [
    { vol: 1, joueur: 8, bot: 5 },
    { vol: 2, joueur: -2, bot: -5 },
  ];

  it('résume le bilan en texte, joueur contre bot', () => {
    render(<BilanFusee points={points} />);
    expect(screen.getByRole('figure', { name: 'Bilan de tes 2 derniers vols' })).toBeTruthy();
    expect(screen.getByText(/Toi \(trait jaune\) : -2 tokens/)).toBeTruthy();
    expect(screen.getByText(/Le bot de référence à ×1.5 \(pointillés blancs\) : -5 tokens/)).toBeTruthy();
  });

  it('reprend chaque vol dans un tableau pour les lecteurs d’écran', () => {
    render(<BilanFusee points={points} />);
    const lignes = within(screen.getByRole('table')).getAllByRole('row');
    expect(lignes.map((ligne) => ligne.textContent)).toEqual(['VolToiBot', '1+8+5', '2-2-5']);
  });

  it('dessine une courbe par joueur, depuis 0', () => {
    const { container } = render(<BilanFusee points={points} />);
    const traces = [...container.querySelectorAll('polyline')].map((p) => p.getAttribute('points'));
    expect(traces).toHaveLength(2);
    for (const trace of traces) expect(trace?.startsWith('0,')).toBe(true);
  });

  it('ne plante pas sans vol', () => {
    render(<BilanFusee points={[]} />);
    expect(screen.getByText(/Toi \(trait jaune\) : 0 tokens/)).toBeTruthy();
  });
});
