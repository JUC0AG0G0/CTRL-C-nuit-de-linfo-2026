import { randomBytes } from 'crypto';
import { describe, expect, it } from 'vitest';
import { jetonValide } from './jeton';
import { Limiteur } from './limiteur';
import { nettoyer } from './outils-musee';

describe('jetonValide', () => {
  // Généré à chaque exécution : aucun secret écrit en dur
  const attendu = randomBytes(16).toString('hex');

  it.each([
    [`Bearer ${attendu}`, true],
    [`bearer   ${attendu}  `, true],
    [`Bearer ${randomBytes(16).toString('hex')}`, false],
    [`Bearer ${attendu}0`, false],
    [`Basic ${attendu}`, false],
    ['Bearer', false],
    ['', false],
  ])('cas %#', (entete, valide) => {
    expect(jetonValide(entete, attendu)).toBe(valide);
  });

  it('refuse un en-tête absent ou multiple', () => {
    expect(jetonValide(undefined, attendu)).toBe(false);
    expect(jetonValide([`Bearer ${attendu}`], attendu)).toBe(false);
  });

  it('refuse tout quand aucun jeton n’est configuré', () => {
    expect(jetonValide('Bearer ', '')).toBe(false);
    expect(jetonValide(`Bearer ${attendu}`, undefined)).toBe(false);
  });
});

describe('Limiteur', () => {
  it('autorise jusqu’au maximum puis refuse jusqu’à la fin de la fenêtre', () => {
    let instant = 0;
    const limiteur = new Limiteur(2, 1000, () => instant);

    expect(limiteur.autoriser()).toBe(true);
    instant = 400;
    expect(limiteur.autoriser()).toBe(true);
    expect(limiteur.autoriser()).toBe(false);

    instant = 1000; // la première tentative sort de la fenêtre
    expect(limiteur.autoriser()).toBe(true);
    expect(limiteur.autoriser()).toBe(false);
  });

  it('utilise l’horloge système par défaut', () => {
    expect(new Limiteur(1, 60_000).autoriser()).toBe(true);
  });
});

describe('nettoyer', () => {
  it('retire les caractères de contrôle et les espaces autour', () => {
    expect(nettoyer('  Visite\u0000 du\u001b soir\n ')).toBe('Visite  du  soir');
  });
});
