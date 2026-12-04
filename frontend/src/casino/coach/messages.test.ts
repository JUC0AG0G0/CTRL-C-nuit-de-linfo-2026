import { describe, expect, it } from 'vitest';
import { avecSigne, formater, pourcentage } from './messages';

describe('messages du coach', () => {
  it('remplace les variables', () => {
    expect(formater('Tu as {total}', { total: 16 })).toBe('Tu as 16');
    expect(formater('{a} et {a}, puis {b}', { a: 'x', b: 2 })).toBe('x et x, puis 2');
  });

  it('laisse une variable inconnue telle quelle', () => {
    expect(formater('Il reste {cartes} cartes', {})).toBe('Il reste {cartes} cartes');
  });

  it('formate un pourcentage', () => {
    expect(pourcentage(1 / 3)).toBe('33\u00a0%');
    expect(pourcentage(0.005)).toBe('1\u00a0%');
    expect(pourcentage(1)).toBe('100\u00a0%');
  });

  it('écrit le signe des gains', () => {
    expect(avecSigne(8)).toBe('+8');
    expect(avecSigne(0)).toBe('0');
    expect(avecSigne(-2)).toBe('-2');
  });
});
