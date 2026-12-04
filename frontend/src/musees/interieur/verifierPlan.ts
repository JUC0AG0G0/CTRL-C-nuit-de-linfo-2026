import { expect, it } from 'vitest';
import { chemin, estLibre, pointDeVue, zoneEn } from './deplacement';
import type { Oeuvre, PlanMusee } from './types';

/**
 * Vérifications communes à tous les plans de musées (à appeler dans un `describe` de test) :
 * chaque œuvre a un emplacement dans sa salle, visible depuis un point libre et atteignable depuis le départ.
 */
export function verifierPlan(plan: PlanMusee, oeuvres: readonly Oeuvre[], salleDepart: string) {
  it('place chaque œuvre une seule fois, dans sa salle', () => {
    expect(plan.emplacements.map((e) => e.slug).sort((a, b) => a.localeCompare(b))).toEqual(oeuvres.map((o) => o.slug).sort((a, b) => a.localeCompare(b)));
    for (const e of plan.emplacements) expect(zoneEn(plan, e.x, e.z)?.id, e.slug).toBe(e.zone);
  });

  it('permet d’admirer chaque œuvre depuis un point libre', () => {
    for (const e of plan.emplacements) {
      const vue = pointDeVue(e);
      expect(estLibre(plan, vue.x, vue.z), e.slug).toBe(true);
    }
  });

  it('démarre dans la bonne salle, sur un point libre', () => {
    expect(zoneEn(plan, plan.depart.x, plan.depart.z)?.id).toBe(salleDepart);
    expect(estLibre(plan, plan.depart.x, plan.depart.z)).toBe(true);
  });

  it('relie toutes les salles : chaque œuvre est atteignable depuis le départ', () => {
    for (const e of plan.emplacements) {
      const vue = pointDeVue(e);
      const etapes = chemin(plan, plan.depart, vue);
      expect(etapes.at(-1)).toEqual(vue);
      for (const etape of etapes) expect(estLibre(plan, etape.x, etape.z), `${e.slug} ${JSON.stringify(etape)}`).toBe(true);
    }
  });

  it('a des portes libres qui relient deux salles existantes', () => {
    for (const p of plan.portes) {
      const cx = (p.rect.x0 + p.rect.x1) / 2;
      const cz = (p.rect.z0 + p.rect.z1) / 2;
      expect(estLibre(plan, cx, cz), p.zones.join('-')).toBe(true);
      for (const id of p.zones) expect(plan.zones.some((z) => z.id === id)).toBe(true);
    }
  });
}
