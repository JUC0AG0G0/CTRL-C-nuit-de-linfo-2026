import { describe, expect, it, vi } from 'vitest';
import { coachAccusation, coachAnnonce } from './des.coach';
import { probaAnnonceVraie } from './des.regles';

// Le vrai calcul par défaut ; certains tests fixent la probabilité pour vérifier les seuils
vi.mock('./des.regles', async (importOriginal) => {
  const original = await importOriginal<typeof import('./des.regles')>();
  return { ...original, probaAnnonceVraie: vi.fn(original.probaAnnonceVraie) };
});

const MES_DES = [3, 3, 1, 5, 6];

describe('coachAccusation', () => {

  it('prévient quand le joueur accuse une annonce probable', () => {
    // (3, 3) : il manque un 3 sur les 5 dés de l'IA, P = 1 − (5/6)^5 ≈ 0,598 : sous le seuil
    expect(coachAccusation({ quantite: 3, valeur: 3 }, MES_DES, 5)).toBeNull();
    // (2, 3) : le joueur a déjà ses deux 3, l'annonce est sûre
    expect(coachAccusation({ quantite: 2, valeur: 3 }, MES_DES, 5)).toEqual({
      code: 'accusation-probable',
      message:
        "Tu as crié « Menteur ! » alors que l'annonce avait 100\u00a0% de chances d'être vraie. Tu avais déjà 2 dés montrant 3, et l'IA avait encore 5 dés sous son gobelet.",
    });
  });

  it('accorde les dés au singulier', () => {
    expect(coachAccusation({ quantite: 1, valeur: 1 }, MES_DES, 1)?.message).toContain(
      'Tu avais déjà 1 dé montrant 1, et l\'IA avait encore 1 dé sous son gobelet.',
    );
  });

  it("accepte une probabilité d'exactement 0,6 pour l'accusation", () => {
    vi.mocked(probaAnnonceVraie).mockReturnValueOnce(0.6);
    expect(coachAccusation({ quantite: 4, valeur: 3 }, MES_DES, 5)?.code).toBe('accusation-probable');
    expect(probaAnnonceVraie).toHaveBeenCalledWith({ quantite: 4, valeur: 3 }, MES_DES, 5);
  });
});

describe('coachAnnonce', () => {

  it('prévient quand le joueur fait une annonce improbable', () => {
    // (4, 3) : il manque deux 3 sur les 5 dés de l'IA, P ≈ 0,196
    expect(coachAnnonce({ quantite: 4, valeur: 3 }, MES_DES, 5)).toEqual({
      code: 'annonce-improbable',
      message:
        "Ton annonce n'avait que 20\u00a0% de chances d'être vraie, vu tes dés : il fallait que l'IA ait au moins 2 dés montrant 3 sur 5.",
    });
    expect(coachAnnonce({ quantite: 3, valeur: 3 }, MES_DES, 5)).toBeNull();
  });

  it('accorde le dé manquant au singulier', () => {
    vi.mocked(probaAnnonceVraie).mockReturnValueOnce(0.1);
    expect(coachAnnonce({ quantite: 3, valeur: 3 }, MES_DES, 5)?.message).toContain("l'IA ait au moins 1 dé montrant 3 sur 5.");
  });

  it('ne dit rien pour une annonce à exactement 0,3', () => {
    vi.mocked(probaAnnonceVraie).mockReturnValueOnce(0.3);
    expect(coachAnnonce({ quantite: 4, valeur: 3 }, MES_DES, 5)).toBeNull();
  });
});
