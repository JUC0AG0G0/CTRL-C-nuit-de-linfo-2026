import { describe, expect, it } from 'vitest';
import { vol } from '../../test/volsFusee';
import { coachEsperance, coachRefaire } from './fusee.coach';

const gainA = (m: number) => vol(10, m);
const perte = () => vol(1.2, null);

describe('coachRefaire', () => {
  it('détecte la tentation de se refaire', () => {
    // après une perte : ×3 et ×4 (moyenne 3.5) ; après un gain : ×1.5
    const message = coachRefaire([gainA(1.5), perte(), gainA(3), gainA(1.5), perte(), gainA(4)]);
    expect(message).toEqual({
      code: 'refaire',
      message:
        'Après une perte, tu vises en moyenne ×3.50, contre ×1.50 après un gain. Viser plus haut pour te refaire ne change rien : chaque vol est indépendant.',
    });
  });

  it('ne regarde que les 5 derniers vols', () => {
    // la perte suivie de ×9 sort de la fenêtre : il ne reste que des objectifs après un gain
    expect(coachRefaire([perte(), gainA(9), gainA(2), gainA(2), gainA(2), gainA(2), gainA(2)])).toBeNull();
  });

  it('ne dit rien si la fenêtre ne contient que des gains', () => {
    expect(coachRefaire([gainA(1.5), gainA(2), gainA(3), gainA(4), gainA(5)])).toBeNull();
  });

  it('ne dit rien si la fenêtre ne contient que des pertes', () => {
    expect(coachRefaire([perte(), perte(), perte(), perte(), perte()])).toBeNull();
  });

  it("ne dit rien si l'objectif après une perte n'est pas plus haut", () => {
    expect(coachRefaire([gainA(3), gainA(3), perte(), gainA(2)])).toBeNull();
  });

  it('ignore les manches illisibles sans planter', () => {
    expect(coachRefaire([{ decisions: 'x' } as never, perte(), gainA(3), gainA(1.5)])?.code).toBe('refaire');
  });
});

describe('coachEsperance', () => {
  const dixVols = [...Array.from({ length: 9 }, () => gainA(1.5)), perte()];

  it('parle tous les 10 vols seulement', () => {
    expect(coachEsperance(0, [])).toBeNull();
    expect(coachEsperance(9, dixVols)).toBeNull();
    expect(coachEsperance(10, dixVols)?.code).toBe('esperance');
    expect(coachEsperance(20, dixVols)?.code).toBe('esperance');
  });

  it('compare les 10 derniers vols du joueur à ceux du bot', () => {
    // joueur : 9 × (+5) − 10 = +35 ; bot : 9 × (+5) − 10 = +35
    expect(coachEsperance(10, [perte(), ...dixVols])?.message).toBe(
      "Quel que soit ton objectif ×m, tu as 0,99 / m de chances de l'atteindre (66 % pour le ×1.5 du bot) : l'espérance reste de −1 % par vol. Sur tes 10 derniers vols : +35 tokens, contre +35 pour le bot.",
    );
  });

  it('se tait sans vol lisible', () => {
    expect(coachEsperance(10, [{ decisions: 'x' } as never])).toBeNull();
  });

  it('affiche un bilan nul ou négatif avec son signe', () => {
    expect(coachEsperance(10, [vol(2, 1)])?.message).toContain(': 0 tokens, contre +5 pour le bot.');
    expect(coachEsperance(10, Array.from({ length: 10 }, perte))?.message).toContain(': -100 tokens, contre -100 pour le bot.');
  });
});
