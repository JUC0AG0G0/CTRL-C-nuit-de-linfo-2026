import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { legalInfo } from '../legal-info';
import MentionsLegales from './MentionsLegales';

function section(titre: string): HTMLElement {
  return screen.getByRole('heading', { level: 2, name: titre }).closest('section') as HTMLElement;
}

describe('<MentionsLegales />', () => {
  afterEach(cleanup);

  it('donne l’éditeur, son e-mail et l’hébergeur', () => {
    render(
      <MemoryRouter>
        <MentionsLegales />
      </MemoryRouter>,
    );

    const editeur = section('Éditeur du site');
    expect(editeur.textContent).toContain(legalInfo.publisherName);
    expect(within(editeur).getByRole('link', { name: legalInfo.publisherEmail }).getAttribute('href')).toBe(
      `mailto:${legalInfo.publisherEmail}`,
    );
    expect(section('Hébergeur').textContent).toContain(legalInfo.hostRcs);
    expect(screen.getAllByRole('link', { name: 'Retour à la planète' })[0].getAttribute('href')).toBe('/');
  });
});
