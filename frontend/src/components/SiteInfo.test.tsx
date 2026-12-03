import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SiteInfo from './SiteInfo';

describe('SiteInfo', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('affiche la date de mise en ligne et le lien du dépôt', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    render(<SiteInfo />);

    expect(screen.getByText(/Dernière mise en ligne : 4 décembre 2026/)).toBeTruthy();
    const lien = screen.getByRole('link', { name: 'Code source sur GitHub' });
    expect(lien.getAttribute('href')).toBe(
      'https://github.com/JUC0AG0G0/CTRL-C-nuit-de-linfo-2026',
    );
  });
});
