import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import Confidentialite from './Confidentialite';

describe('<Confidentialite />', () => {
  afterEach(cleanup);

  it('explique que la progression du casino reste dans le navigateur', () => {
    render(
      <MemoryRouter>
        <Confidentialite />
      </MemoryRouter>,
    );
    const titre = screen.getByRole('heading', { level: 2, name: 'Progression du casino' });
    const section = titre.closest('section');
    expect(section?.textContent).toContain('localStorage');
    expect(section?.textContent).toContain('jamais envoyée');
  });
});
