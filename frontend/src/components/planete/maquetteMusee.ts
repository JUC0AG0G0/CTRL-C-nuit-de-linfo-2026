import * as THREE from 'three';
import { geometrieMusee } from './batimentsMusees';
import type { Musee } from './musees';
import { implanterMusee } from './implantation';

/** Taille des maquettes : petites, mais assez grandes pour être cliquées. */
const ECHELLE = 1.6;


interface Maquette {
  id: string;
  objet: THREE.Group;
  halo: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  lueur: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  /** Sphère invisible, plus large que la maquette, qui reçoit les clics. */
  zone: THREE.Mesh;
}

export interface MaquettesMusees {
  groupe: THREE.Group;
  /** Objets à tester au clic (chacun porte `userData.museeId`). */
  zones: THREE.Object3D[];
  /** Anime les halos et met en évidence la maquette survolée. */
  animer(temps: number, survole: string | null, mouvementReduit: boolean): void;
}

const lumineux = (couleur: number, opacite: number) =>
  new THREE.MeshBasicMaterial({
    color: couleur,
    transparent: true,
    opacity: opacite,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

function creerMaquette(musee: Musee, terrain: THREE.Mesh, materiau: THREE.Material, pierre: THREE.Material): Maquette {
  const objet = new THREE.Group();
  const site = implanterMusee(musee, terrain, ECHELLE);
  const socle = new THREE.Mesh(site.fondation, pierre);
  socle.name = 'fondation';
  objet.add(new THREE.Mesh(geometrieMusee(musee.id), materiau), socle);

  // Surbrillance : disque doré au sol et bulle de lumière.
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.048, 24), lumineux(0xffd84d, 0.55));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.012;
  const lueur = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 8), lumineux(0xfff1a8, 0.07));
  lueur.position.y = 0.036;

  const zone = new THREE.Mesh(
    new THREE.SphereGeometry(0.090, 12, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  zone.visible = false;
  zone.position.y = 0.036;
  zone.userData.museeId = musee.id;
  objet.add(halo, lueur, zone);

  objet.position.copy(site.position);
  objet.quaternion.copy(site.orientation);
  objet.scale.setScalar(ECHELLE);
  objet.name = `musee-${musee.id}`;

  return { id: musee.id, objet, halo, lueur, zone };
}

/** Crée les maquettes de tous les musées, à ajouter à la planète. */
export function creerMaquettesMusees(musees: readonly Musee[], terrain: THREE.Mesh): MaquettesMusees {
  const groupe = new THREE.Group();
  const materiau = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7 });
  const pierre = new THREE.MeshStandardMaterial({ color: 0xe9d5a5, roughness: 0.85 });
  const maquettes = musees.map((m) => creerMaquette(m, terrain, materiau, pierre));
  maquettes.forEach((m) => groupe.add(m.objet));

  return {
    groupe,
    zones: maquettes.map((m) => m.zone),
    animer(temps, survole, mouvementReduit) {
      const pulsation = mouvementReduit ? 0 : Math.sin(temps * 3);
      for (const m of maquettes) {
        m.halo.material.opacity = (m.id === survole ? 0.68 : 0.27) + pulsation * 0.10;
        m.lueur.scale.setScalar(1 + pulsation * 0.12);
      }
    },
  };
}
