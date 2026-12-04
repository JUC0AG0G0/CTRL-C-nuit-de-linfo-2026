import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tirerBooster } from '../../casino/boutique/boosters';
import { pourcentage } from '../../casino/coach/messages';
import { carteDepuisCode } from '../../casino/commun/cartes';
import {
  BOOSTER_DELAI_RETOURNEMENT_MS,
  PRIX_BOOSTER,
  REMBOURSEMENT_DOUBLON,
  TAILLE_BOOSTER,
  TAUX_RARETE,
} from '../../casino/economie.config';
import { lireSauvegarde } from '../../casino/sauvegarde/stockage';
import { rendreAvecCasino } from '../../casino/test/rendreAvecCasino';
import type { CodeCarte } from '../../casino/types';
import Boutique from './Boutique';

// Le contenu de chaque booster est choisi par le test : seul le tirage est remplacé
vi.mock('../../casino/boutique/boosters', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../casino/boutique/boosters')>();
  return { ...original, tirerBooster: vi.fn() };
});

const BOOSTER: CodeCarte[] = ['as-pique', 'roi-coeur', '2-trefle', '7-carreau', 'dame-pique'];

function avecBooster(codes: CodeCarte[] = BOOSTER) {
  vi.mocked(tirerBooster).mockReturnValue(codes.map(carteDepuisCode));
}

function afficher(solde: number, collection: CodeCarte[] = []) {
  return rendreAvecCasino(<Boutique />, { chemin: '/boutique', sauvegarde: { solde, collection } });
}

const acheter = () => screen.getByRole('button', { name: /acheter un booster/i });
const cachees = () => screen.queryAllByRole('img', { name: 'carte cachée' }).length;
const avancer = (ms: number) => act(() => vi.advanceTimersByTime(ms));
// Un act par carte : React ne relance le minuteur suivant qu'après le rendu de la carte retournée
function toutRetourner() {
  for (let i = 0; i < TAILLE_BOOSTER; i++) avancer(BOOSTER_DELAI_RETOURNEMENT_MS);
}

describe('<Boutique />', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    avecBooster();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.mocked(tirerBooster).mockReset();
  });

  it('affiche les taux de rareté issus de la configuration', () => {
    afficher(100);
    const lignes = [
      ['Commune (2 à 10)', TAUX_RARETE.commune, REMBOURSEMENT_DOUBLON.commune],
      ['Rare (valet, dame, roi)', TAUX_RARETE.rare, REMBOURSEMENT_DOUBLON.rare],
      ['Légendaire (as)', TAUX_RARETE.legendaire, REMBOURSEMENT_DOUBLON.legendaire],
    ] as const;
    for (const [nom, taux, rembourse] of lignes) {
      const ligne = screen.getByText(nom).closest('tr');
      expect(ligne?.textContent).toContain(pourcentage(taux));
      expect(ligne?.textContent).toContain(`+${rembourse} tokens`);
    }
  });

  it('achète un booster : -30 tokens, 5 cartes ajoutées à la collection', () => {
    afficher(100);
    fireEvent.click(acheter());
    expect(lireSauvegarde().solde).toBe(100 - PRIX_BOOSTER);
    expect(lireSauvegarde().collection).toEqual(BOOSTER);
  });

  it('retourne les cartes une à une', () => {
    afficher(100);
    fireEvent.click(acheter());
    expect(cachees()).toBe(TAILLE_BOOSTER);
    for (let retournees = 1; retournees <= TAILLE_BOOSTER; retournees++) {
      avancer(BOOSTER_DELAI_RETOURNEMENT_MS);
      expect(cachees()).toBe(TAILLE_BOOSTER - retournees);
    }
    expect(screen.getByRole('figure', { name: 'as de pique' })).toBeTruthy();
    expect(screen.getByText('Doublons recyclés : +0 tokens')).toBeTruthy();
    // Pas de lien vers la collection tant que sa page n'existe pas (plan 15)
    expect(screen.queryByRole('link', { name: /collection/i })).toBeNull();
  });

  it('rembourse les doublons tout de suite', () => {
    afficher(100, ['as-pique']);
    fireEvent.click(acheter());
    expect(lireSauvegarde().solde).toBe(100 - PRIX_BOOSTER + REMBOURSEMENT_DOUBLON.legendaire);

    toutRetourner();
    expect(screen.getAllByText(`Doublon : +${REMBOURSEMENT_DOUBLON.legendaire} tokens`)).toHaveLength(1);
    expect(screen.getByText(`Doublons recyclés : +${REMBOURSEMENT_DOUBLON.legendaire} tokens`)).toBeTruthy();
  });

  it('le même as deux fois : la première est nouvelle, la seconde est un doublon', () => {
    avecBooster(['as-coeur', 'as-coeur', '2-trefle', '3-trefle', '4-trefle']);
    afficher(100);
    fireEvent.click(acheter());
    expect(lireSauvegarde().solde).toBe(100 - PRIX_BOOSTER + REMBOURSEMENT_DOUBLON.legendaire);
    expect(lireSauvegarde().collection).toEqual(['as-coeur', '2-trefle', '3-trefle', '4-trefle']);

    toutRetourner();
    expect(screen.getAllByText(/^Doublon : /)).toHaveLength(1);
  });

  it("rend le focus au bouton d'achat une fois le booster ouvert", () => {
    afficher(100);
    fireEvent.click(acheter());
    toutRetourner();
    expect(document.activeElement).toBe(acheter());
  });

  it("désactive l'achat sous 30 tokens, avec la raison", () => {
    afficher(PRIX_BOOSTER - 1);
    expect((acheter() as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(`Il te faut ${PRIX_BOOSTER} tokens`)).toBeTruthy();
    fireEvent.click(acheter());
    expect(lireSauvegarde().solde).toBe(PRIX_BOOSTER - 1);
  });

  it("un double clic n'achète qu'un booster", () => {
    afficher(100);
    fireEvent.click(acheter());
    fireEvent.click(acheter());
    expect(tirerBooster).toHaveBeenCalledTimes(1);
    expect(lireSauvegarde().solde).toBe(100 - PRIX_BOOSTER);
  });

  it('permet un nouvel achat une fois le booster ouvert', () => {
    afficher(100);
    fireEvent.click(acheter());
    toutRetourner();
    fireEvent.click(acheter());
    // Le second booster ne contient que des doublons : as, roi, 2, 7 et dame
    const { commune, rare, legendaire } = REMBOURSEMENT_DOUBLON;
    expect(lireSauvegarde().solde).toBe(100 - 2 * PRIX_BOOSTER + legendaire + 2 * rare + 2 * commune);
    expect(cachees()).toBe(TAILLE_BOOSTER);
  });

  it('annule les minuteurs au démontage', () => {
    const { unmount } = afficher(100);
    fireEvent.click(acheter());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(() => vi.runAllTimers()).not.toThrow();
    expect(lireSauvegarde().solde).toBe(100 - PRIX_BOOSTER);
  });
});
