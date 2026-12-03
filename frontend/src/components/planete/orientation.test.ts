import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  INCLINAISON_MAX,
  approcher,
  bornerInclinaison,
  decaler,
  ecartAngle,
  orientationVers,
} from './orientation';

/** Position, après rotation, d'un point (lon, lat) de la planète. */
function pointTourne(lon: number, lat: number, rx: number, ry: number) {
  const phi = THREE.MathUtils.degToRad(lat);
  const theta = THREE.MathUtils.degToRad(lon);
  const v = new THREE.Vector3(Math.cos(phi) * Math.cos(theta), Math.sin(phi), -Math.cos(phi) * Math.sin(theta));
  return v.applyEuler(new THREE.Euler(rx, ry, 0));
}

describe('orientation de la planète', () => {
  it.each([
    [2, 48],
    [-100, 40],
    [116, 20],
    [-60, -20],
  ])('place le point (%d, %d) face à la caméra', (lon, lat) => {
    const { x, y } = orientationVers(lon, lat);
    const v = pointTourne(lon, lat, x, y);
    expect(v.z).toBeCloseTo(1);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(0);
  });

  it('ne bascule pas au-delà des pôles', () => {
    expect(orientationVers(0, 89).x).toBe(INCLINAISON_MAX);
    expect(bornerInclinaison(-5)).toBe(-INCLINAISON_MAX);
    expect(bornerInclinaison(0.3)).toBe(0.3);
  });

  it('décale vers l’est et le nord', () => {
    const base = orientationVers(0, 0);
    const vers = decaler(base, 30, 20);
    expect(vers.y).toBeCloseTo(orientationVers(30, 0).y);
    expect(vers.x).toBeCloseTo(THREE.MathUtils.degToRad(20));
    expect(decaler(base, 0, 500).x).toBe(INCLINAISON_MAX);
  });

  it('calcule le plus court écart entre deux angles', () => {
    expect(ecartAngle(0, 1)).toBeCloseTo(1);
    expect(ecartAngle(0, -1)).toBeCloseTo(-1);
    expect(ecartAngle(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    expect(ecartAngle(0, 4 * Math.PI + 0.5)).toBeCloseTo(0.5);
  });

  it('se rapproche de la cible puis s’y arrête', () => {
    let o = { x: 0, y: 0 };
    const cible = { x: 0.5, y: 2 * Math.PI + 1 };
    const premier = approcher(o, cible, 0.1);
    expect(premier.arrivee).toBe(false);
    expect(premier.orientation.y).toBeGreaterThan(0);
    expect(premier.orientation.y).toBeLessThan(1);

    let arrivee = false;
    for (let i = 0; i < 200 && !arrivee; i++) {
      ({ orientation: o, arrivee } = approcher(o, cible, 0.1));
    }
    expect(arrivee).toBe(true);
    expect(o.x).toBe(0.5);
    expect(o.y).toBeCloseTo(1);
  });
});
