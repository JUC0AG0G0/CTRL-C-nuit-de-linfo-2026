import { describe, expect, it } from 'vitest';
import { hasardSequence } from '../../commun/hasard';
import {
  accuser,
  annoncer,
  compter,
  type EtatDes,
  estSurenchereValide,
  gainDes,
  lancer,
  mancheSuivante,
  nouvellePartie,
  probaAnnonceVraie,
  surencheresMinimales,
  totalDes,
} from './des.regles';

/** Une manche en cours, aux dés choisis : seuls les champs utiles au test changent. */
function etatDe(partiel: Partial<EtatDes>): EtatDes {
  return {
    mise: 10,
    desJoueur: [1, 2, 3, 4, 5],
    desIa: [1, 2, 3, 4, 5],
    tour: 'joueur',
    annonce: null,
    auteurAnnonce: null,
    statut: 'en-cours',
    dernierResultat: null,
    manches: 0,
    gagnant: null,
    ...partiel,
  };
}

describe('lancer et compter', () => {
  it('tire des valeurs de 1 à 6', () => {
    // entier(6) = floor(reel × 6) : 0 → 1, 0.99 → 6
    expect(lancer(3, hasardSequence([0, 0.5, 0.99]))).toEqual([1, 4, 6]);
  });

  it('compte les dés montrant une valeur', () => expect(compter([2, 5, 5, 1], 5)).toBe(2));

  it('totalise les dés en jeu', () => expect(totalDes(etatDe({ desIa: [3] }))).toBe(6));
});

describe('surenchères', () => {
  it('valide les surenchères', () => {
    expect(estSurenchereValide({ quantite: 3, valeur: 4 }, { quantite: 4, valeur: 2 }, 10)).toBe(true);
    expect(estSurenchereValide({ quantite: 3, valeur: 4 }, { quantite: 3, valeur: 5 }, 10)).toBe(true);
    expect(estSurenchereValide({ quantite: 3, valeur: 4 }, { quantite: 3, valeur: 3 }, 10)).toBe(false);
    expect(estSurenchereValide(null, { quantite: 11, valeur: 2 }, 10)).toBe(false);
    expect(estSurenchereValide(null, { quantite: 1, valeur: 7 }, 10)).toBe(false);
  });

  it('refuse une quantité nulle ou non entière, et une valeur nulle', () => {
    expect(estSurenchereValide(null, { quantite: 0, valeur: 2 }, 10)).toBe(false);
    expect(estSurenchereValide(null, { quantite: 1.5, valeur: 2 }, 10)).toBe(false);
    expect(estSurenchereValide(null, { quantite: 1, valeur: 0 }, 10)).toBe(false);
    expect(estSurenchereValide(null, { quantite: 1, valeur: 6 }, 10)).toBe(true);
  });

  it('donne les surenchères minimales', () =>
    expect(surencheresMinimales({ quantite: 3, valeur: 4 }, 10)).toEqual([
      { quantite: 4, valeur: 1 },
      { quantite: 4, valeur: 2 },
      { quantite: 4, valeur: 3 },
      { quantite: 4, valeur: 4 },
      { quantite: 3, valeur: 5 },
      { quantite: 3, valeur: 6 },
    ]));

  it('ouvre à une quantité de 1 pour chaque valeur', () =>
    expect(surencheresMinimales(null, 10).map((a) => a.quantite)).toEqual([1, 1, 1, 1, 1, 1]));

  it('ne propose pas de quantité supérieure au total', () =>
    expect(surencheresMinimales({ quantite: 10, valeur: 4 }, 10)).toEqual([
      { quantite: 10, valeur: 5 },
      { quantite: 10, valeur: 6 },
    ]));

  it('aucune surenchère après (total, 6)', () => expect(surencheresMinimales({ quantite: 10, valeur: 6 }, 10)).toEqual([]));
});

describe('probaAnnonceVraie', () => {
  it('vaut 1 quand mes dés suffisent', () => expect(probaAnnonceVraie({ quantite: 2, valeur: 5 }, [5, 5, 1], 5)).toBe(1));

  it('compte les dés adverses manquants', () =>
    expect(probaAnnonceVraie({ quantite: 3, valeur: 5 }, [5, 1], 5)).toBeCloseTo(0.1962, 4));
});

describe('déroulé d’une partie', () => {
  it('tire le premier joueur, puis les dés du joueur, puis ceux de l’IA', () => {
    // entier(2) : 0.6 → 1 = IA ; dés du joueur : 0 → 1 ; dés de l'IA : 0.99 → 6
    const etat = nouvellePartie(10, hasardSequence([0.6, 0, 0, 0, 0, 0, 0.99, 0.99, 0.99, 0.99, 0.99]));
    expect(etat).toEqual(
      etatDe({ tour: 'ia', desJoueur: [1, 1, 1, 1, 1], desIa: [6, 6, 6, 6, 6] }),
    );
    expect(nouvellePartie(10, hasardSequence([0.2])).tour).toBe('joueur');
  });

  it('une annonce passe le tour à l’autre', () => {
    const etat = annoncer(etatDe({}), 'joueur', { quantite: 2, valeur: 3 });
    expect(etat).toMatchObject({ tour: 'ia', annonce: { quantite: 2, valeur: 3 }, auteurAnnonce: 'joueur' });
  });

  it('refuse une annonce invalide', () => {
    const etat = etatDe({ tour: 'ia', annonce: { quantite: 3, valeur: 4 }, auteurAnnonce: 'joueur' });
    expect(annoncer(etat, 'ia', { quantite: 3, valeur: 3 })).toBe(etat);
    expect(annoncer(etat, 'ia', { quantite: 11, valeur: 3 })).toBe(etat);
  });

  it('les 1 ne sont pas des jokers', () => {
    const etat = annoncer(etatDe({ desJoueur: [1, 1, 3], desIa: [2] }), 'joueur', { quantite: 2, valeur: 3 });
    const revele = accuser(etat, 'ia');
    expect(revele.dernierResultat).toEqual({
      accusateur: 'ia',
      annonce: { quantite: 2, valeur: 3 },
      compte: 1,
      perdant: 'joueur',
      desJoueur: [1, 1, 3],
      desIa: [2],
    });
    expect(revele.desJoueur).toHaveLength(2);
    expect(revele).toMatchObject({ statut: 'revelation', manches: 1, tour: 'joueur' });
  });

  it('l’accusateur perd un dé quand l’annonce était vraie', () => {
    const etat = annoncer(etatDe({ desJoueur: [3, 3, 1], desIa: [3, 2] }), 'joueur', { quantite: 3, valeur: 3 });
    const revele = accuser(etat, 'ia');
    expect(revele.dernierResultat).toMatchObject({ compte: 3, perdant: 'ia' });
    expect(revele.desIa).toHaveLength(1);
    expect(revele.desJoueur).toHaveLength(3);
  });

  it('termine la partie quand le perdant n’a plus de dés', () => {
    const etat = annoncer(etatDe({ desJoueur: [4, 4], desIa: [4] }), 'joueur', { quantite: 3, valeur: 4 });
    const fin = accuser(etat, 'ia');
    expect(fin).toMatchObject({ statut: 'terminee', gagnant: 'joueur', desIa: [] });
    expect(gainDes(fin)).toBe(20);
  });

  it('ne rapporte rien quand l’IA gagne', () => {
    const etat = annoncer(etatDe({ desJoueur: [2], desIa: [4, 4] }), 'joueur', { quantite: 1, valeur: 2 });
    const fin = accuser(annoncer(etat, 'ia', { quantite: 2, valeur: 4 }), 'joueur');
    expect(fin).toMatchObject({ statut: 'terminee', gagnant: 'ia' });
    expect(gainDes(fin)).toBe(0);
    expect(gainDes(etatDe({}))).toBe(0);
  });

  it('le perdant commence la manche suivante, avec un dé de moins', () => {
    const etat = annoncer(etatDe({}), 'joueur', { quantite: 4, valeur: 6 });
    const revele = accuser(etat, 'ia');
    // Le joueur a menti (un seul 6 sur la table) : il perd un dé et rouvre
    const suivante = mancheSuivante(revele, hasardSequence([0.99]));
    expect(suivante).toMatchObject({
      tour: 'joueur',
      statut: 'en-cours',
      annonce: null,
      auteurAnnonce: null,
      desJoueur: [6, 6, 6, 6],
      desIa: [6, 6, 6, 6, 6],
      manches: 1,
    });
  });

  it('refuse d’accuser sans annonce, et d’agir hors de son tour', () => {
    const etat = etatDe({});
    expect(accuser(etat, 'joueur')).toBe(etat);
    expect(annoncer(etat, 'ia', { quantite: 1, valeur: 2 })).toBe(etat);
    const annonce = annoncer(etat, 'joueur', { quantite: 1, valeur: 2 });
    expect(accuser(annonce, 'joueur')).toBe(annonce);
    expect(mancheSuivante(annonce, hasardSequence([0]))).toBe(annonce);
  });

  it('refuse toute action une fois la partie finie', () => {
    const fin = etatDe({ statut: 'terminee', gagnant: 'joueur', annonce: { quantite: 1, valeur: 2 } });
    expect(annoncer(fin, 'joueur', { quantite: 2, valeur: 2 })).toBe(fin);
    expect(accuser(fin, 'joueur')).toBe(fin);
    expect(mancheSuivante(fin, hasardSequence([0]))).toBe(fin);
  });
});
