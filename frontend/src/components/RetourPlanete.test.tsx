import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import RetourPlanete from './RetourPlanete';

afterEach(cleanup);

it('ramène à la planète avec le style jouet', () => {
  render(
    <MemoryRouter>
      <RetourPlanete className="self-start" />
    </MemoryRouter>,
  );
  const lien = screen.getByRole('link', { name: 'Retour à la planète' });
  expect(lien.getAttribute('href')).toBe('/');
  expect(lien.className).toContain('jouet-bouton');
  expect(lien.className).toContain('self-start');
});
