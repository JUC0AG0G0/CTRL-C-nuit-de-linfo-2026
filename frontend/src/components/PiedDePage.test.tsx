import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import PiedDePage from './PiedDePage';

function afficherSur(chemin: string) {
  render(
    <MemoryRouter initialEntries={[chemin]}>
      <PiedDePage />
    </MemoryRouter>,
  );
  return screen.getByRole('contentinfo');
}

describe('<PiedDePage />', () => {
  afterEach(cleanup);

  it('mène aux pages d’information et au guide IA', () => {
    afficherSur('/');

    const nav = screen.getByRole('navigation', { name: 'Informations sur le site' });
    const liens = Array.from(nav.querySelectorAll('a')).map((lien) => lien.getAttribute('href'));
    expect(liens).toEqual(['/a-propos', '/mentions-legales', '/confidentialite', '/guide-ia']);
  });

  it('reste visible partout, sauf sur petit écran pendant l’exploration de la planète', () => {
    expect(afficherSur('/a-propos').className).toMatch(/^flex /);
    cleanup();
    expect(afficherSur('/exploration').className).toMatch(/^hidden md:flex /);
  });
});
