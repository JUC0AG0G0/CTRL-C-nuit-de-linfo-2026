import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import PanneauCoach from './PanneauCoach';

describe('<PanneauCoach />', () => {
  afterEach(cleanup);

  it('affiche le message dans une région live', () => {
    render(<PanneauCoach message={{ code: 'risque', message: 'Tu as 62 % de risque de dépasser 21.' }} />);
    const region = screen.getByRole('region', { name: 'Coach' });
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.textContent).toContain('Tu as 62 % de risque de dépasser 21.');
  });

  it('garde la région vide, mais présente, sans message', () => {
    render(<PanneauCoach message={null} />);
    expect(screen.getByRole('region', { name: 'Coach' }).textContent).toBe('');
  });
});
