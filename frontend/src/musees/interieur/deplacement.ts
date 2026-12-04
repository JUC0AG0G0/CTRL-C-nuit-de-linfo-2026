import type { Obstacle, PlanMusee, Point, Rect, TypeDecor, Zone } from './types';

/** Encombrement au sol des éléments de décor (0 = on peut marcher dessus ou c'est accroché au mur). */
const RAYON_DECOR: Record<TypeDecor, number> = {
  colonne: 0.35,
  buste: 0.4,
  vase: 0.35,
  plante: 0.45,
  accueil: 1,
  potelet: 0.15,
  tapis: 0,
  applique: 0,
  'pilier-masp': 0.55,
  'volume-masp': 0,
  'cavalete-masp': 0,
  'maquette-masp': 0.5,
};

/** Rayon au sol du socle d'une œuvre. */
export const RAYON_SOCLE = 0.55;

/** Rayon du personnage (m). */
export const RAYON_PERSONNAGE = 0.35;
/** Vitesse de marche du héros (m/s). */
export const VITESSE_HEROS = 3.2;

const dedans = (r: Rect, x: number, z: number, marge = 0) =>
  x >= r.x0 + marge && x <= r.x1 - marge && z >= r.z0 + marge && z <= r.z1 - marge;

/** Salle qui contient le point (null si dehors). */
export function zoneEn(plan: PlanMusee, x: number, z: number): Zone | null {
  return plan.zones.find((zone) => dedans(zone.rect, x, z)) ?? null;
}

/** Vrai si un personnage de rayon `rayon` peut se tenir en (x, z). */
export function estLibre(plan: PlanMusee, x: number, z: number, rayon = RAYON_PERSONNAGE): boolean {
  const auSol =
    plan.zones.some((zone) => dedans(zone.rect, x, z, rayon)) || plan.portes.some((p) => dedans(p.rect, x, z, rayon));
  if (!auSol) return false;
  if (plan.blocs?.some((b) => dedans({ x0: b.x0 - rayon, z0: b.z0 - rayon, x1: b.x1 + rayon, z1: b.z1 + rayon }, x, z))) return false;
  return obstacles(plan).every((o) => Math.hypot(x - o.x, z - o.z) >= o.rayon + rayon);
}

const caches = new WeakMap<PlanMusee, Obstacle[]>();

/** Tous les obstacles : ceux du plan, les socles des œuvres, les bancs et le décor (calculés une fois par plan). */
export function obstacles(plan: PlanMusee): Obstacle[] {
  const enCache = caches.get(plan);
  if (enCache) return enCache;
  const liste = [
    ...plan.obstacles,
    ...plan.emplacements.filter((e) => !e.vitrine).map((e) => ({ x: e.x, z: e.z, rayon: e.rayon ?? RAYON_SOCLE })),
    ...plan.bancs.map((b) => ({ x: b.x, z: b.z, rayon: 0.7 })),
    ...plan.decors.filter((d) => RAYON_DECOR[d.type] > 0).map((d) => ({ x: d.x, z: d.z, rayon: RAYON_DECOR[d.type] })),
  ];
  caches.set(plan, liste);
  return liste;
}

/**
 * Déplace un personnage en glissant le long des murs et autour des obstacles ronds.
 * Renvoie la nouvelle position (inchangée si tout est bloqué).
 */
export function deplacer(plan: PlanMusee, depuis: Point, dx: number, dz: number, rayon = RAYON_PERSONNAGE): Point {
  let x = depuis.x + dx;
  let z = depuis.z + dz;
  // Repousse hors des obstacles ronds : le mouvement devient tangent, on contourne.
  for (const o of obstacles(plan)) {
    const d = Math.hypot(x - o.x, z - o.z);
    const min = o.rayon + rayon + 0.001;
    if (d < min && d > 0) {
      x = o.x + ((x - o.x) / d) * min;
      z = o.z + ((z - o.z) / d) * min;
    }
  }
  if (estLibre(plan, x, z, rayon)) return { x, z };
  if (estLibre(plan, depuis.x + dx, depuis.z, rayon)) return { x: depuis.x + dx, z: depuis.z };
  if (estLibre(plan, depuis.x, depuis.z + dz, rayon)) return { x: depuis.x, z: depuis.z + dz };
  return { ...depuis };
}

/** Hauteur du sol : altitude de la salle, plus la pente de sa rampe s'il y en a une. */
export function hauteurSol(plan: PlanMusee, x: number, z: number): number {
  const zone = zoneEn(plan, x, z);
  const base = zone?.altitude ?? 0;
  const rampe = zone?.rampe;
  if (!rampe) return base;
  const t = ((rampe.axe === 'x' ? x : z) - rampe.de) / (rampe.a - rampe.de);
  return base + Math.min(1, Math.max(0, t)) * rampe.hauteur;
}

const centre = (r: Rect): Point => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });

/** Ajoute un détour quand un segment traverse un obstacle (un seul détour par obstacle, côté le plus court). */
function contourner(plan: PlanMusee, a: Point, b: Point): Point[] {
  for (const o of obstacles(plan)) {
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const long2 = abx * abx + abz * abz;
    if (long2 === 0) continue;
    const t = Math.min(1, Math.max(0, ((o.x - a.x) * abx + (o.z - a.z) * abz) / long2));
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const d = Math.hypot(o.x - px, o.z - pz);
    const marge = o.rayon + RAYON_PERSONNAGE + 0.4;
    if (t > 0 && t < 1 && d < marge) {
      // Perpendiculaire au segment, du côté où passe déjà le segment.
      const long = Math.sqrt(long2);
      let nx = -abz / long;
      let nz = abx / long;
      if ((px - o.x) * nx + (pz - o.z) * nz < 0) {
        nx = -nx;
        nz = -nz;
      }
      const detour = { x: o.x + nx * (marge + 0.3), z: o.z + nz * (marge + 0.3) };
      return [detour];
    }
  }
  return [];
}

/** Milieux des portes à franchir pour aller d'une salle à l'autre (parcours en largeur du graphe des salles). */
function portesEntre(plan: PlanMusee, zoneDe: string, zoneVers: string): Point[] {
  const precedent = new Map<string, { zone: string; porte: Point }>();
  const file = [zoneDe];
  const vues = new Set(file);
  while (file.length > 0 && !vues.has(zoneVers)) {
    const courante = file.shift() as string;
    for (const p of plan.portes.filter((porte) => porte.zones.includes(courante))) {
      const voisine = p.zones[0] === courante ? p.zones[1] : p.zones[0];
      if (!vues.has(voisine)) {
        vues.add(voisine);
        precedent.set(voisine, { zone: courante, porte: centre(p.rect) });
        file.push(voisine);
      }
    }
  }
  const portes: Point[] = [];
  for (let etape = precedent.get(zoneVers); etape; etape = precedent.get(etape.zone)) portes.unshift(etape.porte);
  return portes;
}

/**
 * Chemin de `de` à `vers` : passe par le milieu des portes entre les salles, et contourne les obstacles.
 * Renvoie la liste des étapes (sans le point de départ, avec l'arrivée).
 */
export function chemin(plan: PlanMusee, de: Point, vers: Point): Point[] {
  const zoneDe = zoneEn(plan, de.x, de.z)?.id;
  const zoneVers = zoneEn(plan, vers.x, vers.z)?.id;
  const portes = zoneDe && zoneVers && zoneDe !== zoneVers ? portesEntre(plan, zoneDe, zoneVers) : [];
  const etapes = [...portes, vers];
  const resultat: Point[] = [];
  let courant = de;
  for (const etape of etapes) {
    resultat.push(...contourner(plan, courant, etape), etape);
    courant = etape;
  }
  return resultat;
}

/** Vrai si le trajet (départ puis étapes) ne passe jamais dans un mur, un bassin ou un obstacle (vérifié tous les 25 cm). */
export function trajetLibre(plan: PlanMusee, de: Point, etapes: readonly Point[], rayon = 0.1): boolean {
  let courant = de;
  for (const etape of etapes) {
    const n = Math.max(1, Math.ceil(Math.hypot(etape.x - courant.x, etape.z - courant.z) / 0.25));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (!estLibre(plan, courant.x + (etape.x - courant.x) * t, courant.z + (etape.z - courant.z) * t, rayon)) return false;
    }
    courant = etape;
  }
  return true;
}

/** Salles voisines (reliées par une porte), utilisées pour n'afficher que les salles proches. */
export function voisines(plan: PlanMusee, zone: string): string[] {
  return plan.portes.filter((p) => p.zones.includes(zone)).map((p) => (p.zones[0] === zone ? p.zones[1] : p.zones[0]));
}

const HAUT = new Set(['KeyW', 'ArrowUp']);
const BAS = new Set(['KeyS', 'ArrowDown']);
const GAUCHE = new Set(['KeyA', 'ArrowLeft']);
const DROITE = new Set(['KeyD', 'ArrowRight']);

/** Touches de déplacement reconnues (positions physiques : ZQSD en AZERTY = WASD en QWERTY). */
export function estToucheDeplacement(code: string): boolean {
  return HAUT.has(code) || BAS.has(code) || GAUCHE.has(code) || DROITE.has(code);
}

/** Direction de marche (vecteur normé, nord = -z) d'après les touches enfoncées. */
export function directionClavier(touches: ReadonlySet<string>): Point {
  const a = (codes: Set<string>) => [...codes].some((c) => touches.has(c));
  const x = (a(DROITE) ? 1 : 0) - (a(GAUCHE) ? 1 : 0);
  const z = (a(BAS) ? 1 : 0) - (a(HAUT) ? 1 : 0);
  const long = Math.hypot(x, z);
  return long === 0 ? { x: 0, z: 0 } : { x: x / long, z: z / long };
}

/** Point où se placer pour admirer une œuvre (devant elle, à distance). */
export function pointDeVue(emplacement: { x: number; z: number; regard: number; vitrine?: boolean }): Point {
  const recul = emplacement.vitrine ? 2.5 : 1.5;
  return { x: emplacement.x + Math.sin(emplacement.regard) * recul, z: emplacement.z + Math.cos(emplacement.regard) * recul };
}
