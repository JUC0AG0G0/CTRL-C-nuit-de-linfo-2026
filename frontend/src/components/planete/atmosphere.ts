import * as THREE from 'three';
import { RAYON } from './relief';

export function creerAtmosphere() {
  const materiau = new THREE.ShaderMaterial({
    uniforms: { intensite: { value: 0.62 } },
    vertexShader: `
      varying vec3 normale;
      varying vec3 versCamera;
      void main() {
        vec4 positionVue = modelViewMatrix * vec4(position, 1.0);
        normale = normalize(normalMatrix * normal);
        versCamera = -positionVue.xyz;
        gl_Position = projectionMatrix * positionVue;
      }
    `,
    fragmentShader: `
      uniform float intensite;
      varying vec3 normale;
      varying vec3 versCamera;
      void main() {
        float bord = abs(dot(normalize(normale), normalize(versCamera)));
        float halo = smoothstep(0.0, 0.24, bord) * (1.0 - smoothstep(0.24, 0.76, bord));
        gl_FragColor = vec4(0.19, 0.55, 1.0, halo * intensite);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const objet = new THREE.Mesh(new THREE.SphereGeometry(RAYON + 0.085, 48, 24), materiau);
  objet.name = 'atmosphere';
  return objet;
}
