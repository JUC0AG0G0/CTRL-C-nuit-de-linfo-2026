import * as THREE from 'three';
import type { Musee } from './musees';
import { RAYON, altitudeTerre, versVecteur } from './relief';

/** Taille des maquettes : petites, mais assez grandes pour être cliquées. */
const ECHELLE = 1.6;
const ECHELLE_SURVOL = 1.95;
const HAUT = new THREE.Vector3(0, 1, 0);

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
  /** Anime les halos et grossit la maquette survolée. */
  animer(temps: number, dt: number, survole: string | null, mouvementReduit: boolean): void;
}

const materiau = (couleur: number, eclat = 0) =>
  new THREE.MeshStandardMaterial({
    color: couleur,
    flatShading: true,
    roughness: 0.55,
    emissive: couleur,
    emissiveIntensity: eclat,
  });

const lumineux = (couleur: number, opacite: number) =>
  new THREE.MeshBasicMaterial({
    color: couleur,
    transparent: true,
    opacity: opacite,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

/** Petit musée en jouet : socle, colonnes, façade et toit en pyramide de la couleur du musée. */
function creerMaquette(musee: Musee, partage: { colonne: THREE.CylinderGeometry; blanc: THREE.Material }): Maquette {
  const objet = new THREE.Group();

  const socle = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.058), materiau(0xfff4d6, 0.1));
  socle.position.y = 0.007;
  const facade = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.03, 0.03), materiau(0xfde7b0, 0.15));
  facade.position.set(0, 0.029, -0.01);
  objet.add(socle, facade);
  for (const x of [-0.027, -0.009, 0.009, 0.027]) {
    const colonne = new THREE.Mesh(partage.colonne, partage.blanc);
    colonne.position.set(x, 0.029, 0.016);
    objet.add(colonne);
  }
  const toit = new THREE.Mesh(new THREE.ConeGeometry(0.054, 0.032, 4), materiau(musee.couleur, 0.5));
  toit.rotation.y = Math.PI / 4;
  toit.position.y = 0.06;
  objet.add(toit);

  // Surbrillance : disque doré au sol et bulle de lumière.
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), lumineux(0xffd84d, 0.55));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.003;
  const lueur = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 8), lumineux(0xfff1a8, 0.2));
  lueur.position.y = 0.036;

  const zone = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 8, 6),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  zone.position.y = 0.036;
  zone.userData.museeId = musee.id;
  objet.add(halo, lueur, zone);

  // Posé sur le relief, à la verticale du sol.
  const normale = versVecteur(musee.lon, musee.lat);
  objet.position.copy(normale).multiplyScalar(RAYON + altitudeTerre(normale) - 0.008);
  objet.quaternion.setFromUnitVectors(HAUT, normale);
  objet.scale.setScalar(ECHELLE);
  objet.name = `musee-${musee.id}`;

  return { id: musee.id, objet, halo, lueur, zone };
}

/** Crée les maquettes de tous les musées, à ajouter à la planète. */
export function creerMaquettesMusees(musees: readonly Musee[]): MaquettesMusees {
  const groupe = new THREE.Group();
  const partage = {
    colonne: new THREE.CylinderGeometry(0.0055, 0.0055, 0.03, 6),
    blanc: materiau(0xffffff, 0.2),
  };
  const maquettes = musees.map((m) => creerMaquette(m, partage));
  maquettes.forEach((m) => groupe.add(m.objet));

  return {
    groupe,
    zones: maquettes.map((m) => m.zone),
    animer(temps, dt, survole, mouvementReduit) {
      const pulsation = mouvementReduit ? 0 : Math.sin(temps * 3);
      const k = mouvementReduit ? 1 : 1 - Math.exp(-12 * dt);
      for (const m of maquettes) {
        const visee = m.id === survole ? ECHELLE_SURVOL : ECHELLE;
        m.objet.scale.setScalar(m.objet.scale.x + (visee - m.objet.scale.x) * k);
        m.halo.material.opacity = 0.5 + pulsation * 0.2;
        m.lueur.scale.setScalar(1 + pulsation * 0.12);
      }
    },
  };
}
