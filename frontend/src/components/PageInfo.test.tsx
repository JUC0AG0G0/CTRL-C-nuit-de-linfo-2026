import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import PageInfo, { Section } from './PageInfo';

describe('<PageInfo />', () => {
  afterEach(cleanup);

  it('affiche le titre, l’introduction, les sections et un lien pour retourner sur le site', () => {
    render(
      <MemoryRouter>
        <PageInfo titre="Ma page" chapo={<p>Une introduction</p>}>
          <Section titre="Un bloc">
            <p>Du texte</p>
          </Section>
        </PageInfo>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Ma page' })).toBeTruthy();
    expect(screen.getByText('Une introduction')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Un bloc' }).closest('section')?.textContent).toContain('Du texte');
    expect(screen.getByRole('link', { name: '← Retourner sur le site' }).getAttribute('href')).toBe('/');
  });
});
