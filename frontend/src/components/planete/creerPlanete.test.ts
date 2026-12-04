import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { versVecteur } from './relief';
import { creerGeometriePlanete, versLonLat } from './creerPlanete';

describe('géométrie de la planète', () => {
  it('convertit un point de la sphère en longitude / latitude', () => {
    const [lon0, lat0] = versLonLat(new THREE.Vector3(1, 0, 0));
    expect(lon0).toBeCloseTo(0);
    expect(lat0).toBeCloseTo(0);
    expect(versLonLat(new THREE.Vector3(0, 1, 0))[1]).toBeCloseTo(90);
    expect(versLonLat(new THREE.Vector3(0, 0, -1))[0]).toBeCloseTo(90);
  });

  it('affiche les sept continents, en relief, entourés d’océan', () => {
    const { geometrie, facesParContinent } = creerGeometriePlanete(12);
    const presents = new Set(facesParContinent.filter((c) => c !== null));
    expect([...presents].sort((a, b) => a.localeCompare(b))).toEqual(
      ['afrique', 'amerique-nord', 'amerique-sud', 'asie', 'europe', 'oceanie', 'antarctique'].sort((a, b) => a.localeCompare(b)),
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

  it('dessine l’Inde et le Japon et garde la mer entre le Japon et le continent', () => {
    const { geometrie, facesParContinent } = creerGeometriePlanete();
    const materiau = new THREE.MeshBasicMaterial();
    const globe = new THREE.Mesh(geometrie, materiau);
    const rayon = new THREE.Raycaster();
    for (const [lon, lat, attendu] of [[77.6, 12.9, 'asie'], [139.7, 35.7, 'asie'],
      [142, 43, 'asie'], [133.5, 39, null], [86, 15, null]] as const) {
      const direction = versVecteur(lon, lat);
      rayon.set(direction.clone().multiplyScalar(2), direction.negate());
      const [face] = rayon.intersectObject(globe, false);
      expect(facesParContinent[face.faceIndex!], `${lon}, ${lat}`).toBe(attendu);
    }
    geometrie.dispose();
    materiau.dispose();
  });

});
