import { describe, expect, it } from 'vitest';
import { hasardCrypto, hasardSequence } from '../commun/hasard';
import { TAILLE_BOOSTER } from '../economie.config';
import type { Rarete } from '../types';
import { cartesDeRarete, marquerDoublons, RARETES, remboursement, tirerBooster, tirerCarte, tirerRarete } from './boosters';

describe('boosters', () => {
  it('répartit les 52 cartes en 36 communes, 12 rares et 4 légendaires', () => {
    expect(RARETES).toEqual(['commune', 'rare', 'legendaire']);
    expect(cartesDeRarete('commune')).toHaveLength(36);
    expect(cartesDeRarete('rare')).toHaveLength(12);
    expect(cartesDeRarete('legendaire').map((c) => c.code)).toEqual(['as-pique', 'as-coeur', 'as-carreau', 'as-trefle']);
  });

  it.each<[number, Rarete]>([
    [0, 'commune'],
    [0.799, 'commune'],
    [0.8, 'rare'],
    [0.969, 'rare'],
    [0.971, 'legendaire'],
    [0.9999, 'legendaire'],
  ])('reel() = %f → %s', (u, r) => expect(tirerRarete(hasardSequence([u]))).toBe(r));

  it('respecte les taux sur 10 000 tirages', () => {
    const comptes: Record<Rarete, number> = { commune: 0, rare: 0, legendaire: 0 };
    const n = 10_000;
    for (let i = 0; i < n; i++) comptes[tirerRarete(hasardCrypto)]++;
    expect(comptes.commune / n).toBeGreaterThanOrEqual(0.78);
    expect(comptes.commune / n).toBeLessThanOrEqual(0.82);
    expect(comptes.rare / n).toBeGreaterThanOrEqual(0.155);
    expect(comptes.rare / n).toBeLessThanOrEqual(0.185);
    expect(comptes.legendaire / n).toBeGreaterThanOrEqual(0.02);
    expect(comptes.legendaire / n).toBeLessThanOrEqual(0.04);
  });

  it('tire une carte de la bonne rareté', () => expect(tirerCarte(hasardSequence([0.98, 0.5])).valeur).toBe('as'));

  it('un booster contient 5 cartes', () => {
    expect(TAILLE_BOOSTER).toBe(5);
    expect(tirerBooster(hasardCrypto)).toHaveLength(TAILLE_BOOSTER);
  });

  it('marque les doublons comme ajouterCartes', () => {
    expect(marquerDoublons(['as-pique', '2-coeur', '2-coeur'], ['as-pique'])).toEqual([true, false, true]);
  });

  it('rembourse selon la rareté', () => expect(remboursement(['as-pique', 'roi-coeur', '2-trefle'])).toBe(20 + 5 + 2));

  it('ne rembourse rien sans doublon', () => expect(remboursement([])).toBe(0));
});
