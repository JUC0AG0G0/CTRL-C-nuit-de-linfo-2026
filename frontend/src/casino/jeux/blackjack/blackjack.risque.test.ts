import { describe, expect, it } from 'vitest';
import { carteDepuisCode } from '../../commun/cartes';
import type { CodeCarte } from '../../types';
import { type EtatBlackjack, nouvelleMainDepuisPaquet } from './blackjack.regles';
import { risqueDepasser } from './blackjack.risque';

const cartes = (...codes: CodeCarte[]) => codes.map(carteDepuisCode);

/** Croupier 5 + roi caché ; paquet restant : 2, 6, as, 9. */
function etatAvecJoueur(...joueur: CodeCarte[]): EtatBlackjack {
  const etat = nouvelleMainDepuisPaquet(
    10,
    cartes('10-pique', '5-coeur', '6-trefle', 'roi-carreau', '2-pique', '6-pique', 'as-coeur', '9-trefle'),
  );
  return { ...etat, joueur: cartes(...joueur) };
}

describe('risqueDepasser', () => {
  it('compte la carte cachée du croupier parmi les inconnues, pas sa carte visible', () => {
    // joueur 16 : dépassent 21 le 6, le 9 et le roi caché, sur 5 inconnues (2, 6, as, 9, roi)
    expect(risqueDepasser(etatAvecJoueur('10-pique', '6-trefle'))).toBe(3 / 5);
  });

  it('affiche 0 % pour as + 6 : l’as compte 1', () => {
    expect(risqueDepasser(etatAvecJoueur('as-pique', '6-coeur'))).toBe(0);
  });

  it('vaut 1 à 21 dur', () => {
    expect(risqueDepasser(etatAvecJoueur('10-pique', '5-carreau', '6-coeur'))).toBe(1);
  });
});
