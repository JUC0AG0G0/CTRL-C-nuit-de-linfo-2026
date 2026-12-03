import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOLDE_DEPART } from '../economie.config';
import { CLE_SAUVEGARDE, ecrireSauvegarde, lireSauvegarde, sauvegardeNeuve } from './stockage';

const valide = { version: 1, solde: 10, museesDebloques: [], collection: [], historique: {} };

describe('stockage de la sauvegarde', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('renvoie une sauvegarde neuve si la clé est absente', () => {
    expect(lireSauvegarde()).toEqual({
      version: 1,
      solde: SOLDE_DEPART,
      museesDebloques: [],
      collection: [],
      historique: {},
    });
  });

  it('renvoie un nouvel objet à chaque sauvegarde neuve', () => {
    const premiere = sauvegardeNeuve();
    premiere.collection.push('as-pique');
    expect(sauvegardeNeuve().collection).toEqual([]);
  });

  it.each([
    '{oups',
    'null',
    '42',
    '[]',
    JSON.stringify({ ...valide, version: 2 }),
    JSON.stringify({ ...valide, solde: -5 }),
    JSON.stringify({ ...valide, solde: 'abc' }),
    JSON.stringify({ ...valide, solde: 1.5 }),
    JSON.stringify({ ...valide, museesDebloques: 'x' }),
    JSON.stringify({ ...valide, collection: [42] }),
    JSON.stringify({ ...valide, historique: null }),
    JSON.stringify({ ...valide, historique: { blackjack: 'x' } }),
  ])('remplace la valeur illisible %s par une sauvegarde neuve', (brut) => {
    localStorage.setItem(CLE_SAUVEGARDE, brut);
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART);
  });

  it('relit ce qui a été écrit', () => {
    ecrireSauvegarde({ ...sauvegardeNeuve(), solde: 42, museesDebloques: ['fusee'] });
    expect(lireSauvegarde()).toMatchObject({ solde: 42, museesDebloques: ['fusee'] });
  });

  it('ne plante pas si localStorage lève une exception', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART);
    expect(() => ecrireSauvegarde(sauvegardeNeuve())).not.toThrow();
  });
});
