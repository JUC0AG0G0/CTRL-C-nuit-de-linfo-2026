import * as THREE from 'three';
import { expect, it } from 'vitest';
import { geometrieMusee } from './batimentsMusees';
import { creerGeometriePlanete } from './creerPlanete';
import { implanterMusee } from './implantation';
import { MUSEES } from './musees';

it('pose toutes les fondations sur leur continent, sans intersection entre les musées', () => {
  const { geometrie, facesParContinent } = creerGeometriePlanete();
  const materiau = new THREE.MeshBasicMaterial();
  const terrain = new THREE.Mesh(geometrie, materiau);
  const position = new THREE.Vector3();
  const rayon = new THREE.Raycaster();
  const empreinte = new THREE.Box3(new THREE.Vector3(-0.12, 0.9, -0.08), new THREE.Vector3(0.12, 1.2, 0.08));
  const triangle = new THREE.Triangle();
  const sol = geometrie.getAttribute('position');
  const sites = MUSEES.map((musee) => {
    const site = implanterMusee(musee, terrain, 1.6);
    const inverse = site.orientation.clone().invert();
    const facesHorsContinent: number[] = [];
    for (let i = 0; i < facesParContinent.length; i++) {
      if (facesParContinent[i] === musee.continent) continue;
      triangle.a.fromBufferAttribute(sol, i * 3).applyQuaternion(inverse);
      triangle.b.fromBufferAttribute(sol, i * 3 + 1).applyQuaternion(inverse);
      triangle.c.fromBufferAttribute(sol, i * 3 + 2).applyQuaternion(inverse);
      if (empreinte.intersectsTriangle(triangle)) facesHorsContinent.push(i);
    }
    expect(facesHorsContinent, musee.id).toEqual([]);
    const batiment = geometrieMusee(musee.id);
    batiment.computeBoundingBox();
    expect(batiment.boundingBox!.min.x).toBeGreaterThanOrEqual(-0.075);
    expect(batiment.boundingBox!.max.x).toBeLessThanOrEqual(0.075);
    expect(batiment.boundingBox!.min.z).toBeGreaterThanOrEqual(-0.05);
    expect(batiment.boundingBox!.max.z).toBeLessThanOrEqual(0.05);
    batiment.dispose();
    rayon.ray.direction.set(0, -1, 0).applyQuaternion(site.orientation);
    for (const [x, z] of [[-0.12, -0.08], [-0.12, 0.08], [0, 0], [0.12, -0.08], [0.12, 0.08]]) {
      position.set(x, 0.05, z);
      rayon.ray.origin.copy(position.applyQuaternion(site.orientation).add(site.position));
      const [touche] = rayon.intersectObject(terrain, false);
      expect(facesParContinent[touche.faceIndex!]).toBe(musee.continent);
      expect(touche.distance).toBeGreaterThan(0.048);
    }
    const sommets = site.fondation.getAttribute('position');
    expect(sommets.getY(0)).toBeCloseTo(0.011);
    expect(Math.min(...Array.from({ length: sommets.count }, (_, i) => sommets.getY(i)))).toBeLessThan(0);
    site.fondation.dispose();
    return site;
  });
  for (const [i, site] of sites.entries()) {
    for (const autre of sites.slice(i + 1)) {
      expect(site.position.distanceTo(autre.position)).toBeGreaterThan(0.30);
    }
  }
  geometrie.dispose();
  materiau.dispose();
}, 15_000);
