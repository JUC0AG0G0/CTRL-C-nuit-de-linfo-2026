import { describe, expect, it } from 'vitest';
import { MUSEES } from './musees';
import { REGLES_JEUX } from './regles-jeux';

describe('règles des jeux', () => {
  it.each(MUSEES.map((m) => m.slug))('donne un but et des étapes non vides pour %s', (slug) => {
    const { but, etapes, astuce } = REGLES_JEUX[slug];

    expect(but.trim()).not.toBe('');
    expect(etapes.length).toBeGreaterThan(0);
    for (const texte of [...etapes, astuce ?? but]) expect(texte.trim()).not.toBe('');
  });
});
