import { describe, expect, it } from 'vitest';
import { configSalle } from '../salles';
import { MUSEES, configMusee } from './index';

describe('registre des musées', () => {
  it('donne le musée par défaut ou par slug', () => {
    expect(configMusee()).toBe(MUSEES[0]);
    expect(configMusee('exemple')?.titre).toMatch(/petit musée/);
    expect(configMusee('inconnu')).toBeUndefined();
  });

  it.each(MUSEES.map((m) => [m.slug, m] as const))('les salles du musée %s sont dans le registre', (_, musee) => {
    expect(musee.salles.length).toBeGreaterThan(0);
    for (const { salle } of musee.salles) expect(configSalle(salle), salle).toBeDefined();
  });
});
