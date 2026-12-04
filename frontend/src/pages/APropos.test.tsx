import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import APropos from './APropos';

describe('<APropos />', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    render(
      <MemoryRouter>
        <APropos />
      </MemoryRouter>,
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('présente le projet et l’équipe', () => {
    expect(screen.getByRole('heading', { level: 1, name: 'À propos' })).toBeTruthy();
    const equipe = screen.getByRole('heading', { level: 2, name: 'Qui sommes-nous ?' }).closest('section');
    expect(equipe?.textContent).toContain('CTRL+C');
    expect(screen.getByRole('link', { name: 'Code source sur GitHub' })).toBeTruthy();
  });

  it('mène à l’exploration, au guide IA et aux pages légales', () => {
    const cible = (nom: RegExp | string) => screen.getByRole('link', { name: nom }).getAttribute('href');

    expect(cible('Exploration')).toBe('/exploration');
    expect(cible('guide IA')).toBe('/guide-ia');
    expect(cible(/mentions\s+légales/)).toBe('/mentions-legales');
    expect(cible('politique de confidentialité')).toBe('/confidentialite');
  });
});
