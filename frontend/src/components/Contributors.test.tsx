import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Contributors, { texteContributions } from './Contributors';

const jules = {
  login: 'jules',
  html_url: 'https://github.com/jules',
  avatar_url: 'https://avatars.example/jules.png',
  type: 'User',
  contributions: 12,
};
const robot = { ...jules, login: 'dependabot', type: 'Bot' };

function repondre(corps: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(corps) });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('Contributors', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("affiche les contributeurs humains et les met en cache", async () => {
    repondre([jules, robot]);
    render(<Contributors />);

    expect(await screen.findByText('jules')).toBeTruthy();
    expect(screen.queryByText('dependabot')).toBeNull();
    expect(screen.getByText('12 contributions')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /L’équipe derrière le musée/ }).textContent).toContain('1');
    expect(screen.getByRole('link', { name: /jules/ }).getAttribute('href')).toBe('https://github.com/jules');
    expect(JSON.parse(sessionStorage.getItem('github-contributors') ?? '[]')).toEqual([jules]);
  });

  it("utilise le cache sans appeler l'API", async () => {
    sessionStorage.setItem('github-contributors', JSON.stringify([jules]));
    const fetchMock = repondre([]);
    render(<Contributors />);

    expect(await screen.findByText('jules')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("n'affiche rien si l'API refuse", async () => {
    const fetchMock = repondre(null, false);
    const { container } = render(<Contributors />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container.innerHTML).toBe('');
  });

  it("n'affiche rien sans réseau", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('hors ligne'));
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<Contributors />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container.innerHTML).toBe('');
  });

  it('fonctionne quand le stockage de session est indisponible', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    repondre([jules]);
    render(<Contributors />);

    expect(await screen.findByText('jules')).toBeTruthy();
  });

  it('accorde le nombre de contributions', () => {
    expect(texteContributions(1)).toBe('1 contribution');
    expect(texteContributions(3)).toBe('3 contributions');
    expect(texteContributions(0)).toBeNull();
    expect(texteContributions()).toBeNull();
  });
});
