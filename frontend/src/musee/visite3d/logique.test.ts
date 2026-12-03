import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { explorerLUnivers } from '../salles/explorer-l-univers';
import type { ConfigSalle } from '../types';
import { RAYON_VISITEUR, TANGAGE_MAX, deplacer, orienter, touche, vecteurDeplacement } from './deplacement';
import { oeuvreVisee, slugDe } from './interaction';
import { LARGEUR_PORTE, accrocherTableaux, construirePlan, pieceA } from './plan';
import { couleurDepuisSlug, couperTexte, textureTableau } from './texture';
import type { Boite } from './types';

const t = (...codes: string[]) => new Set(codes);

describe('vecteurDeplacement', () => {
  it('ne bouge pas sans touche', () => {
    expect(vecteurDeplacement(t(), 0, 1)).toEqual({ x: 0, z: 0 });
    expect(vecteurDeplacement(t('ArrowUp', 'ArrowDown'), 0, 1)).toEqual({ x: 0, z: 0 });
  });

  it('avance vers -z et se décale sur le côté (flèches et ZQSD/WASD)', () => {
    const v = vecteurDeplacement(t('ArrowUp'), 0, 2);
    expect(v.x).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(-2);
    expect(vecteurDeplacement(t('KeyS'), 0, 1).z).toBeCloseTo(1);
    expect(vecteurDeplacement(t('KeyD'), 0, 1).x).toBeCloseTo(1);
    expect(vecteurDeplacement(t('ArrowLeft'), 0, 1).x).toBeCloseTo(-1);
  });

  it("suit l'angle du regard et garde la même vitesse en diagonale", () => {
    const v = vecteurDeplacement(t('KeyW'), -Math.PI / 2, 1);
    expect(v.x).toBeCloseTo(1);
    expect(v.z).toBeCloseTo(0);
    const d = vecteurDeplacement(t('KeyW', 'KeyD'), 0, 1);
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(1);
  });
});

describe('collisions', () => {
  const mur: Boite = { minX: 0, maxX: 1, minZ: -5, maxZ: 5 };

  it('détecte le contact disque / boîte', () => {
    expect(touche(1.2, 0, 0.3, mur)).toBe(true);
    expect(touche(1.4, 0, 0.3, mur)).toBe(false);
    expect(touche(1.2, 5.2, 0.3, mur)).toBe(true);
  });

  it('bloque contre un mur et glisse le long', () => {
    expect(deplacer({ x: 2, z: 0 }, { x: -1, z: 0 }, [mur])).toEqual({ x: 1.5, z: 0 });
    expect(deplacer({ x: 2, z: 0 }, { x: -1, z: 0.5 }, [mur])).toEqual({ x: 1.5, z: 0.5 });
    expect(deplacer({ x: 2, z: 0 }, { x: 0.5, z: 0 }, [mur])).toEqual({ x: 2.5, z: 0 });
    expect(deplacer({ x: 1.5, z: 0 }, { x: -3, z: 0 }, [mur]).x).toBeGreaterThan(1);
    expect(deplacer({ x: 2, z: 0 }, { x: 0, z: 0 }, [mur], RAYON_VISITEUR)).toEqual({ x: 2, z: 0 });
  });
});

describe('orienter', () => {
  it('tourne et limite le tangage', () => {
    const vue = orienter({ angle: 0, tangage: 0 }, 100, -100, 0.01);
    expect(vue.angle).toBeCloseTo(-1);
    expect(vue.tangage).toBeCloseTo(1);
    expect(orienter(vue, 0, -1000).tangage).toBe(TANGAGE_MAX);
    expect(orienter(vue, 0, 10_000).tangage).toBe(-TANGAGE_MAX);
  });
});

describe('plan du musée', () => {
  const petite: ConfigSalle = {
    ...explorerLUnivers,
    slug: 'petite',
    salle: { ...explorerLUnivers.salle, slug: 'petite', nom: 'Petite' },
    mur: [],
    objets3D: [{ slug: 'boson-de-higgs', forme: 'cube', couleur: 0, position: [1, 1] }],
  };
  const salles = [
    { config: explorerLUnivers, oeuvres: explorerLUnivers.oeuvres, largeur: 12, profondeur: 10 },
    { config: petite, oeuvres: explorerLUnivers.oeuvres.slice(0, 2) },
  ];
  const plan = construirePlan(salles);

  it("aligne les pièces d'ouest en est", () => {
    expect(plan.pieces.map((p) => [p.slug, p.x, p.largeur, p.profondeur])).toEqual([
      ['explorer-l-univers', 0, 12, 10],
      ['petite', 12, 10, 8],
    ]);
    expect(pieceA(plan, 5, 0)?.slug).toBe('explorer-l-univers');
    expect(pieceA(plan, 13, 3.5)?.slug).toBe('petite');
    expect(pieceA(plan, 13, 4.5)).toBeUndefined();
    expect(pieceA(plan, 40, 0)).toBeUndefined();
  });

  it('ferme les pièces et perce une porte entre elles', () => {
    const fermee = (x: number, z: number) => plan.murs.some((m) => touche(x, z, 0.01, m));
    expect(fermee(-0.1, 0)).toBe(true);
    expect(fermee(22.1, 0)).toBe(true);
    expect(fermee(6, -5.1)).toBe(true);
    expect(fermee(15, 4.1)).toBe(true);
    expect(fermee(12, 0)).toBe(false);
    expect(fermee(12, LARGEUR_PORTE / 2 + 0.1)).toBe(true);
    // On passe la porte, mais pas à travers le mur.
    const passe = deplacer({ x: 11, z: 0 }, { x: 2, z: 0 }, plan.obstacles);
    expect(passe.x).toBeCloseTo(13);
    expect(deplacer({ x: 11, z: 3 }, { x: 2, z: 0 }, plan.obstacles).x).toBeLessThan(12);
  });

  it('accroche les œuvres 2D aux murs et pose les 3D sur des piédestaux', () => {
    const p1 = plan.piedestaux.filter((p) => p.position[0] < 12);
    expect(p1.map((p) => p.slug)).toEqual(explorerLUnivers.objets3D.map((o) => o.slug));
    expect(p1[0].position).toEqual([6 - 3, -2]);
    expect(plan.piedestaux.at(-1)).toMatchObject({ slug: 'boson-de-higgs', titre: 'Découverte du boson de Higgs', position: [18, 1] });
    expect(plan.tableaux.map((t) => t.slug)).toEqual([
      'ondes-gravitationnelles',
      'atterrissage-falcon-9',
      'ondes-gravitationnelles',
    ]);
    expect(plan.obstacles).toHaveLength(plan.murs.length + plan.piedestaux.length);
    expect(plan.depart).toEqual({ x: 1.5, z: 0, angle: -Math.PI / 2 });
  });

  it('ignore les œuvres 3D absentes des données', () => {
    const vide = construirePlan([{ config: explorerLUnivers, oeuvres: [] }]);
    expect(vide.piedestaux).toEqual([]);
    expect(vide.tableaux).toEqual([]);
  });

  it('espace les tableaux régulièrement, à tour de rôle sur chaque pan', () => {
    const oeuvres = ['a', 'b', 'c'].map((slug) => ({ ...explorerLUnivers.oeuvres[0], slug }));
    const pans = [
      { axe: 'x' as const, fixe: -4, debut: 0, fin: 9, rotationY: 0 },
      { axe: 'z' as const, fixe: 1, debut: -4, fin: 4, rotationY: 1 },
    ];
    expect(accrocherTableaux(oeuvres, pans).map(({ slug, x, z, rotationY }) => [slug, x, z, rotationY])).toEqual([
      ['a', 3, -4, 0],
      ['c', 6, -4, 0],
      ['b', 1, 0, 1],
    ]);
  });
});

describe('visée', () => {
  function objet(slug: string | null, z: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1));
    if (slug) mesh.userData.slug = slug;
    mesh.position.z = z;
    mesh.updateMatrixWorld();
    return mesh;
  }
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.updateMatrixWorld();

  it('renvoie la première œuvre touchée au centre', () => {
    const rayon = new THREE.Raycaster();
    expect(oeuvreVisee(rayon, camera, [objet('loin', -6), objet('pres', -3)])).toBe('pres');
    expect(oeuvreVisee(rayon, camera, [objet('derriere', -6), objet(null, -3)])).toBeNull();
    expect(oeuvreVisee(rayon, camera, [objet('trop-loin', -20)])).toBeNull();
    expect(oeuvreVisee(rayon, camera, [objet('cote', -3)], new THREE.Vector2(0.9, 0))).toBeNull();
  });

  it('remonte aux parents pour trouver le slug', () => {
    const groupe = new THREE.Group();
    groupe.userData.slug = 'g';
    const enfant = new THREE.Object3D();
    groupe.add(enfant);
    expect(slugDe(enfant)).toBe('g');
    expect(slugDe(null)).toBeNull();
  });
});

describe('texture des tableaux', () => {
  it('coupe les titres sans couper les mots', () => {
    expect(couperTexte('Première image  d’un trou noir', 12)).toEqual(['Première', 'image d’un', 'trou noir']);
    expect(couperTexte('', 10)).toEqual([]);
  });

  it('donne une couleur stable par slug', () => {
    expect(couleurDepuisSlug('a')).toBe(couleurDepuisSlug('a'));
    expect(couleurDepuisSlug('a')).toMatch(/^hsl\(\d+, 55%, 38%\)$/);
  });

  it('dessine la toile, ou renvoie null sans canvas 2D', () => {
    const ctx = { fillRect: vi.fn(), fillText: vi.fn() } as unknown as CanvasRenderingContext2D;
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
    expect(textureTableau('s', 'Un titre assez long pour deux lignes', 2020)).toBeInstanceOf(THREE.CanvasTexture);
    expect(ctx.fillText).toHaveBeenCalledWith('2020', 256, 344);
    vi.mocked(ctx.fillText).mockClear();
    textureTableau('s', 'Court', null);
    expect(ctx.fillText).toHaveBeenCalledTimes(1);
    spy.mockReturnValue(null);
    expect(textureTableau('s', 't', null)).toBeNull();
    spy.mockRestore();
  });
});
