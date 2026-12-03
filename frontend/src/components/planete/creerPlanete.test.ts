import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { creerGeometriePlanete, versLonLat } from './creerPlanete';

describe('géométrie de la planète', () => {
  it('convertit un point de la sphère en longitude / latitude', () => {
    const [lon0, lat0] = versLonLat(new THREE.Vector3(1, 0, 0));
    expect(lon0).toBeCloseTo(0);
    expect(lat0).toBeCloseTo(0);
    expect(versLonLat(new THREE.Vector3(0, 1, 0))[1]).toBeCloseTo(90);
    expect(versLonLat(new THREE.Vector3(0, 0, -1))[0]).toBeCloseTo(90);
  });

  it('affiche les cinq continents, en relief, entourés d’océan', () => {
    const { geometrie, facesParContinent } = creerGeometriePlanete(12);
    const presents = new Set(facesParContinent.filter((c) => c !== null));
    expect([...presents].sort()).toEqual(
      ['afrique', 'amerique-nord', 'amerique-sud', 'asie', 'europe'].sort(),
    );
    expect(facesParContinent).toContain(null);

    const pos = geometrie.getAttribute('position');
    expect(geometrie.getAttribute('color').count).toBe(pos.count);
    expect(facesParContinent.length).toBe(pos.count / 3);
    let rayonMax = 0;
    for (let i = 0; i < pos.count; i++) {
      rayonMax = Math.max(rayonMax, new THREE.Vector3().fromBufferAttribute(pos, i).length());
    }
    expect(rayonMax).toBeGreaterThan(1.03);
    geometrie.dispose();
  });
});
