import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { introDejaVue, retenirIntroVue } from './intro';

describe('intro jouée une seule fois', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('retient que l’intro a été vue', () => {
    expect(introDejaVue()).toBe(false);
    retenirIntroVue();
    expect(introDejaVue()).toBe(true);
  });

  it('rejoue l’intro si le stockage est indisponible', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    expect(() => retenirIntroVue()).not.toThrow();
    expect(introDejaVue()).toBe(false);
  });
});
