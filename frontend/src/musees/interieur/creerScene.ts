import * as THREE from 'three';
import {
  DISTANCE_DEFAUT,
  type Vec3,
  adoucir,
  amortir,
  bornerDistance,
  reculPortrait,
  interpoler,
  murGenant,
  positionSpectateur,
  vueOeuvre,
} from './camera';
import {
  RAYON_PERSONNAGE,
  VITESSE_HEROS,
  chemin,
  deplacer,
  directionClavier,
  estLibre,
  estToucheDeplacement,
  hauteurSol,
  pointDeVue,
  trajetLibre,
  voisines,
  zoneEn,
} from './deplacement';
import { type TypeEvenement, creerHasard, creerPlanificateur } from './evenements';
import { type CommandeInspection, ZOOM_DEFAUT, creerInspection } from './inspection';
import { CHAMP_INSPECTION, type Encombrement, SANS_ENCOMBREMENT, cadrage } from './cadrage';
import { type NiveauQualite, creerMesureQualite } from './qualite';
import { ecartAngle } from '../../components/planete/orientation';
import type { PlanMusee, Point, Zone } from './types';
import type { DecorMusee } from './definition';
import {
  COUCHES_SOL,
  COULEUR_DEHORS,
  MUR_BAS,
  creerBancs,
  creerDecors,
  creerHalos,
  creerMurs,
  creerSocles,
  creerSolExterieur,
  creerSols,
  creerTableaux,
  creerVitrine,
  hauteurSocle,
  segmentsMurs,
} from './modeles/decor';
import { creerMateriaux } from './modeles/fusion';
import {
  geometrieAgent,
  geometrieChat,
  geometrieCorpsVisiteur,
  geometrieDeambulateur,
  geometrieHeros,
  geometrieTeteVisiteur,
  geometrieTorche,
} from './modeles/personnages';
import { type RegistreSculptures, creerSculpture } from './modeles/sculptures';

export interface OptionsSceneMusee {
  plan: PlanMusee;
  /** Sculptures des œuvres (par slug) ; une œuvre sans sculpture devient un cube doré. */
  sculptures?: RegistreSculptures;
  /** Décor propre au musée (coupoles, verrières…). */
  decor?: DecorMusee;
  /** Clic sur une œuvre en vue spectateur. */
  onOeuvre?: (slug: string) => void;
  /** Le héros est arrivé devant l'œuvre demandée depuis la liste. */
  onArrivee?: (slug: string) => void;
  /** Le héros change de salle (nom avec article). */
  onZone?: (nom: string) => void;
  /** Annonce d'un petit événement (pour la zone aria-live). */
  onAnnonce?: (texte: string) => void;
  /** Clic dans le vide pendant l'inspection. */
  onFondClique?: () => void;
  /** Hasard injectable (tests reproductibles). */
  hasard?: () => number;
}

export interface InfoRendu {
  appels: number;
  triangles: number;
  qualite: NiveauQualite;
}

export interface ControleMusee {
  inspecter(slug: string): void;
  quitterInspection(): void;
  allerVersOeuvre(slug: string): void;
  /** Joystick tactile : vecteur (x, z) de longueur ≤ 1, nord = -z. */
  joystick(x: number, z: number): void;
  /** Place prise par les panneaux (cartel, liste) : l'œuvre inspectée se centre dans ce qui reste. */
  cadrerInspection(e: Encombrement): void;
  info(): InfoRendu;
}

export interface SceneMusee extends ControleMusee {
  redimensionner(largeur: number, hauteur: number): void;
  dispose(): void;
}

type Mode = 'libre' | 'aller' | 'inspection' | 'retour';

interface Personnage {
  x: number;
  z: number;
  cap: number;
  phase: number;
  etapes: Point[];
}

interface Visiteur extends Personnage {
  attente: number;
  foule: boolean;
}

interface Acteur extends Personnage {
  type: TypeEvenement;
  vitesse: number;
  pause: number;
  aFaitPause: boolean;
  parcouru: number;
  total: number;
  /** Le chat file vers son perchoir et s'y assoit (au lieu de traverser la salle). */
  perchoir?: { regard: number };
}

const SEUIL_CLIC = 6;
const DUREE_TRANSITION = 0.8;
/** Peu de visiteurs : le musée reste vivant sans alourdir le rendu. */
const VISITEURS = 4;
/** Plan proche de la caméra : pas plus près que nécessaire, pour garder la précision de profondeur (sinon les surfaces voisines scintillent). */
const PROCHE_CAMERA = 0.3;
/** Les sculptures sont un peu réduites pour tenir dans les petites salles. */
const ECHELLE_OEUVRE = 0.78;
const COULEURS_VISITEURS = [0xef6f8e, 0x6bbf73, 0xf2c14e, 0x9b6cf0, 0x4fc3f7, 0xff9f1c, 0xc72530, 0x2f6fb3];
const PEAUX = [0xffd8b5, 0xe8b48a, 0xc98b62, 0x8d5a3b, 0xf5cfa8];

export function creerSceneMusee(conteneur: HTMLElement, options: OptionsSceneMusee): SceneMusee {
  const { plan } = options;
  // Générateur à graine (pas Math.random) : reproductible en test, et sans point chaud de sécurité pour Sonar.
  const hasard = options.hasard ?? creerHasard(Date.now() % 2147483647);
  const mouvementReduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const tactile = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tactile ? 1.25 : 1.75));
  renderer.setClearColor(COULEUR_DEHORS);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'default';
  conteneur.appendChild(canvas);

  const scene = new THREE.Scene();
  // Brouillard couleur pierre : le dallage du dehors se fond dans le fond, aucun vide visible.
  const brouillard = new THREE.Fog(COULEUR_DEHORS, 16, 34);
  scene.fog = brouillard;
  const camera = new THREE.PerspectiveCamera(45, 1, PROCHE_CAMERA, 120);
  scene.add(new THREE.HemisphereLight(0xfff8e7, 0x8a7a66, 1.6));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.4);
  soleil.position.set(12, 25, 10);
  scene.add(soleil);

  const mats = creerMateriaux();

  // --- Décor ---------------------------------------------------------------
  const { solPierre, solParquet } = creerSols(plan, mats);
  const murs = segmentsMurs(plan);
  const blocMurs = creerMurs(murs, mats);
  scene.add(
    creerSolExterieur(plan),
    solPierre,
    solParquet,
    blocMurs.mesh,
    creerSocles(plan, mats),
    creerBancs(plan, mats),
    creerTableaux(plan, mats),
    creerDecors(plan, mats),
  );
  const halos = creerHalos(plan, mats);
  scene.add(halos);
  const zoneParId = new Map(plan.zones.map((z) => [z.id, z]));
  /** Toits : affichés au-dessus des salles visibles, sauf celle du héros et sous la caméra (ils gêneraient la vue). */
  const toits: { zone: Zone; objet: THREE.Object3D }[] = [];
  /** Décor rattaché à une salle : affiché seulement quand la salle est visible. */
  const decorsDeSalle: { zone: string; objet: THREE.Object3D }[] = [];
  for (const { objet, zone, toit } of options.decor?.(plan, mats) ?? []) {
    scene.add(objet);
    const salle = zone ? zoneParId.get(zone) : undefined;
    if (toit && salle) toits.push({ zone: salle, objet });
    else if (zone) decorsDeSalle.push({ zone, objet });
  }
  const majToits = () => {
    for (const { zone, objet } of toits) {
      // Marge de 4 m : un toit juste à côté de la caméra passerait encore devant le héros.
      const { x0, x1, z0, z1 } = zone.rect;
      const { x, z } = camera.position;
      const sousCamera = x > x0 - 4 && x < x1 + 4 && z > z0 - 4 && z < z1 + 4;
      objet.visible = visibles.has(zone.id) && zone !== zoneCourante && !sousCamera;
    }
  };

  // --- Œuvres ----------------------------------------------------------------
  const zonesCliquables = new THREE.Group(); // jamais affiché : sert seulement au clic
  const oeuvres = plan.emplacements.map((e) => {
    const sol = hauteurSol(plan, e.x, e.z);
    const socle = hauteurSocle(e, plan);
    const groupe = creerSculpture(e.slug, mats, options.sculptures ?? {});
    groupe.position.set(e.x, sol + socle, e.z);
    groupe.rotation.y = e.regard;
    groupe.scale.setScalar(ECHELLE_OEUVRE);
    scene.add(groupe);
    if (e.vitrine) scene.add(creerVitrine(e, sol, mats));
    const boite = new THREE.Box3().setFromObject(groupe);
    const taille = boite.getSize(new THREE.Vector3());
    const zone = new THREE.Mesh(new THREE.BoxGeometry(Math.max(taille.x, 1), taille.y + socle, Math.max(taille.z, 1)));
    zone.position.set(e.x, sol + (taille.y + socle) / 2, e.z);
    zone.userData.slug = e.slug;
    zonesCliquables.add(zone);
    return { emplacement: e, groupe, zone, sol, socle, echelle: 1 };
  });
  zonesCliquables.updateMatrixWorld(true);
  const oeuvreParSlug = new Map(oeuvres.map((o) => [o.emplacement.slug, o]));

  // --- Personnages -----------------------------------------------------------
  const heros = new THREE.Mesh(geometrieHeros(), mats.jouet);
  heros.name = 'heros';
  scene.add(heros);
  let capVise = Math.PI;
  const etatHeros: Personnage & { cibleOeuvre: string | null } = {
    ...plan.depart,
    cap: Math.PI,
    phase: 0,
    etapes: [],
    cibleOeuvre: null,
  };

  const ombres = new THREE.InstancedMesh(
    (() => {
      const g = new THREE.CircleGeometry(0.45, 14);
      g.rotateX(-Math.PI / 2);
      return g;
    })(),
    mats.ombre,
    VISITEURS + 4,
  );
  ombres.name = 'ombres';
  // Les matrices des ombres changent à chaque image ; leur sphère de culling initiale devient vite fausse.
  ombres.frustumCulled = false;
  scene.add(ombres);

  const corps = new THREE.InstancedMesh(geometrieCorpsVisiteur(), mats.teinte, VISITEURS);
  const tetes = new THREE.InstancedMesh(geometrieTeteVisiteur(), mats.teinte, VISITEURS);
  corps.name = 'visiteurs';
  // Les visiteurs circulent entre les salles : ne pas culler leur maillage sur une borne calculée au départ.
  corps.frustumCulled = false;
  tetes.frustumCulled = false;
  scene.add(corps, tetes);
  const couleur = new THREE.Color();
  const pointsDeVue = plan.emplacements.map((e) => ({ e, p: pointDeVue(e) }));
  /** Buts de promenade : devant chaque œuvre, et les points de flânerie du plan. */
  const buts: Point[] = [...pointsDeVue.map((c) => c.p), ...(plan.flanerie ?? [])];
  const visiteurs: Visiteur[] = [];
  for (let i = 0; i < VISITEURS; i++) {
    const foule = i < plan.foule.length;
    const depart = foule ? plan.foule[i] : buts[Math.floor(hasard() * buts.length)];
    visiteurs.push({ x: depart.x, z: depart.z, cap: 0, phase: hasard() * 6, etapes: [], attente: 1 + hasard() * 5, foule });
    corps.setColorAt(i, couleur.setHex(COULEURS_VISITEURS[i % COULEURS_VISITEURS.length]));
    tetes.setColorAt(i, couleur.setHex(PEAUX[i % PEAUX.length]));
  }
  const etoile = plan.emplacements.find((e) => e.vitrine);

  // Acteurs des événements (un seul visible à la fois).
  const modelesActeurs: Record<TypeEvenement, THREE.Object3D> = {
    chat: new THREE.Mesh(geometrieChat(), mats.jouet),
    deambulateur: new THREE.Mesh(geometrieDeambulateur(), mats.jouet),
    agent: new THREE.Group().add(
      new THREE.Mesh(geometrieAgent(), mats.jouet),
      new THREE.Mesh(
        geometrieTorche(),
        new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
      ),
    ),
  };
  for (const [type, objet] of Object.entries(modelesActeurs)) {
    objet.visible = false;
    objet.name = `acteur-${type}`;
    scene.add(objet);
  }
  let acteur: Acteur | null = null;
  const planificateur = creerPlanificateur(hasard);

  // --- État de la caméra et des modes -----------------------------------------
  const distanceInitiale = plan.decors.some((decor) => decor.type === 'volume-masp') ? 14 : DISTANCE_DEFAUT;
  let distance = distanceInitiale;
  let cibleLisse: Vec3 = { x: etatHeros.x, y: 1, z: etatHeros.z };
  let mode: Mode = 'libre';
  const transition = { de: { position: cibleLisse, cible: cibleLisse }, vers: { position: cibleLisse, cible: cibleLisse }, t: 0 };
  let retour: { position: Vec3; cible: Vec3 } | null = null;
  let cameraCible: Vec3 = cibleLisse;
  const placerCamera = (position: Vec3, cible: Vec3) => {
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(cible.x, cible.y, cible.z);
    cameraCible = cible;
  };
  placerCamera(positionSpectateur(cibleLisse, distance), cibleLisse);

  // Inspection : l'œuvre est recopiée dans une petite scène à part, devant un voile sombre.
  const inspection = creerInspection({ inertie: !mouvementReduit, rotationAuto: !mouvementReduit });
  const sceneInspection = new THREE.Scene();
  sceneInspection.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.8));
  const lampe = new THREE.PointLight(0xfff1d6, 30, 0, 2);
  lampe.position.set(2, 3, 4);
  sceneInspection.add(lampe);
  const pivot = new THREE.Group();
  sceneInspection.add(pivot);
  const cameraInspection = new THREE.PerspectiveCamera(CHAMP_INSPECTION, 1, 0.05, 50);
  let taille = { largeur: 1, hauteur: 1 };
  let encombrementInspection = SANS_ENCOMBREMENT;
  let distanceCadrage = ZOOM_DEFAUT;
  /** Centre l'œuvre inspectée dans la zone que les panneaux laissent libre, à une taille qui y tient. */
  const cadrer = () => {
    const { largeur, hauteur } = taille;
    const c = cadrage(largeur, hauteur, encombrementInspection);
    distanceCadrage = c.distance;
    cameraInspection.aspect = largeur / hauteur;
    cameraInspection.setViewOffset(largeur, hauteur, c.decalageX, c.decalageY, largeur, hauteur);
    cameraInspection.updateProjectionMatrix();
    sale = true;
  };
  const voile = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ color: 0x0d102b, transparent: true, opacity: 0.6, depthTest: false }),
  );
  const sceneVoile = new THREE.Scene();
  sceneVoile.add(voile);
  const cameraVoile = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let inspectee: string | null = null;
  let sale = true;

  // --- Qualité, salles visibles, annonces ---------------------------------------
  const qualite = creerMesureQualite();
  let niveau: NiveauQualite = 'normal';
  let zoneCourante: Zone | null = null;
  /** Salles affichées : celle du héros et ses voisines. */
  let visibles = new Set<string>();
  const afficherOeuvres = () => {
    for (const o of oeuvres) o.groupe.visible = visibles.has(o.emplacement.zone) && o.emplacement.slug !== inspectee;
  };
  const afficherDecors = () => {
    for (const d of decorsDeSalle) d.objet.visible = visibles.has(d.zone);
  };
  const majZone = () => {
    const zone = zoneEn(plan, etatHeros.x, etatHeros.z);
    if (!zone || zone === zoneCourante) return;
    zoneCourante = zone;
    visibles = new Set([zone.id, ...voisines(plan, zone.id)]);
    afficherOeuvres();
    afficherDecors();
    options.onZone?.(zone.nom);
  };

  // --- Entrées -------------------------------------------------------------------
  const touches = new Set<string>();
  const joystick = { x: 0, z: 0 };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointeurs = new Map<number, { x: number; y: number }>();
  let depart: { x: number; y: number; t: number } | null = null;
  let deplace = false;
  let ecartPince = 0;
  let survol: string | null = null;

  const viser = (e: { clientX: number; clientY: number }): boolean => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    camera.updateMatrixWorld();
    cameraInspection.updateMatrixWorld();
    return true;
  };
  const oeuvreSous = (e: { clientX: number; clientY: number }): string | null => {
    if (!viser(e)) return null;
    raycaster.setFromCamera(ndc, camera);
    const cibles = zonesCliquables.children.filter((z) => oeuvreParSlug.get(z.userData.slug as string)?.groupe.visible);
    return (raycaster.intersectObjects(cibles, false)[0]?.object.userData.slug as string | undefined) ?? null;
  };
  const solSous = (e: { clientX: number; clientY: number }): Point | null => {
    if (!viser(e)) return null;
    raycaster.setFromCamera(ndc, camera);
    const point = raycaster.intersectObjects([solPierre, solParquet], false)[0]?.point;
    return point ? { x: point.x, z: point.z } : null;
  };
  const toucheInspectee = (e: { clientX: number; clientY: number }): boolean => {
    if (!viser(e)) return false;
    pivot.quaternion.copy(inspection.orientation);
    sceneInspection.updateMatrixWorld();
    raycaster.setFromCamera(ndc, cameraInspection);
    return raycaster.intersectObject(pivot, true).length > 0;
  };

  const surPointeurBas = (e: PointerEvent) => {
    pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    depart = { x: e.clientX, y: e.clientY, t: performance.now() };
    deplace = pointeurs.size > 1;
    canvas.setPointerCapture?.(e.pointerId);
  };
  const surPointeurBouge = (e: PointerEvent) => {
    const avant = pointeurs.get(e.pointerId);
    if (pointeurs.size === 2 && avant) {
      // Pincement : zoom.
      pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...pointeurs.values()];
      const ecart = Math.hypot(a.x - b.x, a.y - b.y);
      if (ecartPince > 0) zoomer((ecartPince - ecart) * 0.03);
      ecartPince = ecart;
      return;
    }
    if (!avant || !depart) {
      if (mode !== 'libre') return;
      survol = oeuvreSous(e);
      canvas.style.cursor = survol ? 'pointer' : 'default';
      return;
    }
    if (!deplace && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) >= SEUIL_CLIC) deplace = true;
    if (deplace && mode === 'inspection') {
      inspection.glisser(e.clientX - avant.x, e.clientY - avant.y, 1 / 60);
      sale = true;
    }
    pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const surPointeurHaut = (e: PointerEvent) => {
    const clic = depart !== null && !deplace && pointeurs.size === 1;
    pointeurs.delete(e.pointerId);
    if (pointeurs.size < 2) ecartPince = 0;
    if (pointeurs.size > 0) return;
    depart = null;
    inspection.relacher();
    if (!clic) return;
    if (mode === 'inspection') {
      if (!toucheInspectee(e)) options.onFondClique?.();
      return;
    }
    if (mode !== 'libre') return;
    const slug = oeuvreSous(e);
    if (slug) {
      options.onOeuvre?.(slug);
      return;
    }
    const sol = solSous(e);
    if (sol && estLibre(plan, sol.x, sol.z)) {
      etatHeros.etapes = chemin(plan, etatHeros, sol);
      etatHeros.cibleOeuvre = null;
    }
  };
  const surPointeurAnnule = (e: PointerEvent) => {
    pointeurs.delete(e.pointerId);
    depart = null;
    ecartPince = 0;
    inspection.relacher();
  };
  const zoomer = (delta: number) => {
    if (mode === 'inspection') {
      inspection.zoomer(delta * 0.3);
      sale = true;
    } else if (mode === 'libre') {
      distance = bornerDistance(distance + delta);
    }
  };
  const surMolette = (e: WheelEvent) => {
    e.preventDefault();
    zoomer(Math.sign(e.deltaY) * 1.2);
  };
  const champSaisie = (cible: EventTarget | null) =>
    cible instanceof HTMLElement && (cible.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(cible.tagName));
  const COMMANDES: Record<string, CommandeInspection> = {
    ArrowLeft: 'gauche',
    ArrowRight: 'droite',
    ArrowUp: 'haut',
    ArrowDown: 'bas',
    '+': 'plus',
    '=': 'plus',
    '-': 'moins',
    '0': 'recentrer',
  };
  const surToucheBas = (e: KeyboardEvent) => {
    if (champSaisie(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (mode === 'inspection') {
      const commande = COMMANDES[e.key];
      if (!commande) return;
      e.preventDefault();
      inspection.commande(commande);
      sale = true;
      return;
    }
    if (!estToucheDeplacement(e.code)) return;
    if (e.code.startsWith('Arrow')) e.preventDefault();
    touches.add(e.code);
  };
  const surToucheHaut = (e: KeyboardEvent) => touches.delete(e.code);
  const surPerteFocus = () => touches.clear();

  canvas.addEventListener('pointerdown', surPointeurBas);
  canvas.addEventListener('pointermove', surPointeurBouge);
  canvas.addEventListener('pointerup', surPointeurHaut);
  canvas.addEventListener('pointercancel', surPointeurAnnule);
  canvas.addEventListener('wheel', surMolette, { passive: false });
  window.addEventListener('keydown', surToucheBas);
  window.addEventListener('keyup', surToucheHaut);
  window.addEventListener('blur', surPerteFocus);

  // --- Mises à jour ------------------------------------------------------------------
  /** Avance un personnage le long de ses étapes ; renvoie vrai s'il marche. */
  const suivre = (p: Personnage, vitesse: number, dt: number, collisions: boolean): boolean => {
    const etape = p.etapes[0];
    if (!etape) return false;
    const dx = etape.x - p.x;
    const dz = etape.z - p.z;
    const d = Math.hypot(dx, dz);
    const pas = vitesse * dt;
    if (d <= pas || d < 0.05) {
      p.etapes.shift();
      if (!collisions || estLibre(plan, etape.x, etape.z)) {
        p.x = etape.x;
        p.z = etape.z;
      }
    } else {
      const suivant = collisions ? deplacer(plan, p, (dx / d) * pas, (dz / d) * pas) : { x: p.x + (dx / d) * pas, z: p.z + (dz / d) * pas };
      if (collisions && suivant.x === p.x && suivant.z === p.z) p.etapes.shift(); // coincé : on abandonne l'étape
      p.x = suivant.x;
      p.z = suivant.z;
    }
    p.cap = Math.atan2(dx, dz);
    return true;
  };

  const majHeros = (dt: number) => {
    const clavier = directionClavier(touches);
    const dir = clavier.x || clavier.z ? clavier : joystick;
    const force = Math.min(1, Math.hypot(dir.x, dir.z));
    let marche = false;
    if (force > 0.05) {
      etatHeros.etapes = [];
      etatHeros.cibleOeuvre = null;
      const pas = VITESSE_HEROS * force * dt;
      const nx = (dir.x / Math.hypot(dir.x, dir.z)) * pas;
      const nz = (dir.z / Math.hypot(dir.x, dir.z)) * pas;
      const suivant = deplacer(plan, etatHeros, nx, nz, RAYON_PERSONNAGE);
      marche = suivant.x !== etatHeros.x || suivant.z !== etatHeros.z;
      etatHeros.x = suivant.x;
      etatHeros.z = suivant.z;
      capVise = Math.atan2(nx, nz);
    } else {
      const capAvant = etatHeros.cap;
      marche = suivre(etatHeros, VITESSE_HEROS, dt, true);
      if (marche) capVise = etatHeros.cap;
      etatHeros.cap = capAvant;
      if (!marche && etatHeros.cibleOeuvre) {
        const o = oeuvreParSlug.get(etatHeros.cibleOeuvre);
        if (o) capVise = Math.atan2(o.emplacement.x - etatHeros.x, o.emplacement.z - etatHeros.z);
        const slug = etatHeros.cibleOeuvre;
        etatHeros.cibleOeuvre = null;
        options.onArrivee?.(slug);
      }
    }
    // Le héros se tourne en douceur au lieu de pivoter d'un coup.
    etatHeros.cap += ecartAngle(etatHeros.cap, capVise) * Math.min(1, dt * 12);
    etatHeros.phase = marche ? etatHeros.phase + dt * 11 : 0;
    poserPersonnage(heros, etatHeros);
    majZone();
  };

  const poserPersonnage = (objet: THREE.Object3D, p: Personnage) => {
    const sol = hauteurSol(plan, p.x, p.z);
    objet.position.set(p.x, sol + Math.abs(Math.sin(p.phase)) * 0.08, p.z);
    objet.rotation.set(0, p.cap, Math.sin(p.phase) * 0.07);
  };

  const matrice = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const vPos = new THREE.Vector3();
  const vEch = new THREE.Vector3(1, 1, 1);
  const ombre = (i: number, x: number, z: number, taille = 1) => {
    ombres.setMatrixAt(i, matrice.compose(vPos.set(x, hauteurSol(plan, x, z) + COUCHES_SOL.ombre, z), quat.identity(), vEch.set(taille, 1, taille)));
  };

  /** Un visiteur : foule immobile, marche vers une œuvre, ou pause devant elle. Renvoie vrai s'il marche. */
  const majVisiteur = (v: Visiteur, dt: number): boolean => {
    if (v.foule) {
      // Les visiteurs déclarés dans la foule restent dans le champ et regardent une œuvre proche.
      const oeuvre = etoile ?? pointsDeVue.reduce<(typeof pointsDeVue)[number] | undefined>((proche, candidate) =>
        !proche || Math.hypot(candidate.p.x - v.x, candidate.p.z - v.z) < Math.hypot(proche.p.x - v.x, proche.p.z - v.z)
          ? candidate
          : proche,
      undefined)?.e;
      if (oeuvre) v.cap = Math.atan2(oeuvre.x - v.x, oeuvre.z - v.z);
      v.phase += dt * 2;
      return false;
    }
    if (v.etapes.length > 0) return suivre(v, 1.1, dt, false);
    v.attente -= dt;
    if (v.attente <= 0) {
      const cible = buts[Math.floor(hasard() * buts.length)];
      v.etapes = chemin(plan, v, { x: cible.x + (hasard() - 0.5), z: cible.z + (hasard() - 0.5) });
      v.attente = 3 + hasard() * 5;
    } else {
      const proche = pointsDeVue.find((c) => Math.hypot(c.p.x - v.x, c.p.z - v.z) < 2);
      if (proche) v.cap = Math.atan2(proche.e.x - v.x, proche.e.z - v.z);
    }
    return false;
  };

  /** Les visiteurs s'écartent poliment de la visiteuse au déambulateur. */
  const laisserPasser = (v: Visiteur, dt: number) => {
    if (acteur?.type !== 'deambulateur') return;
    const d = Math.hypot(v.x - acteur.x, v.z - acteur.z);
    if (d >= 1.4 || d === 0) return;
    const pousse = deplacer(plan, v, ((v.x - acteur.x) / d) * dt * 1.2, ((v.z - acteur.z) / d) * dt * 1.2);
    v.x = pousse.x;
    v.z = pousse.z;
  };

  const poserVisiteur = (i: number, v: Visiteur, marche: boolean) => {
    const balance = Math.sin(v.phase) * (v.foule ? 0.03 : 0.07);
    const rebond = marche ? Math.abs(Math.sin(v.phase)) * 0.07 : 0;
    matrice.compose(
      vPos.set(v.x, hauteurSol(plan, v.x, v.z) + rebond, v.z),
      quat.setFromEuler(euler.set(0, v.cap, balance)),
      vEch.set(0.95, 0.95, 0.95),
    );
    corps.setMatrixAt(i, matrice);
    tetes.setMatrixAt(i, matrice);
    ombre(i + 1, v.x, v.z, 0.9);
  };

  const majVisiteurs = (dt: number) => {
    const actifs = niveau === 'leger' ? Math.ceil(VISITEURS / 2) : VISITEURS;
    corps.count = actifs;
    tetes.count = actifs;
    for (let i = 0; i < actifs; i++) {
      const v = visiteurs[i];
      const marche = majVisiteur(v, dt);
      laisserPasser(v, dt);
      if (marche) v.phase += dt * 9;
      poserVisiteur(i, v, marche);
    }
    for (let i = actifs; i < VISITEURS; i++) ombre(i + 1, 0, -1000, 0);
    corps.instanceMatrix.needsUpdate = true;
    tetes.instanceMatrix.needsUpdate = true;
  };

  /** Trajet qui traverse la salle du héros, un peu devant lui, pour rester dans le champ. */
  const traversee = (zone: Zone): { de: Point; vers: Point } | null => {
    const { x0, x1, z0, z1 } = zone.rect;
    const versEst = hasard() < 0.5;
    for (const decalage of [1.6, -1.6, 3, 0, -3]) {
      const z = Math.min(z1 - 1, Math.max(z0 + 1, etatHeros.z + decalage));
      const a = { x: x0 + 0.8, z };
      const b = { x: x1 - 0.8, z };
      if (estLibre(plan, a.x, a.z) && estLibre(plan, b.x, b.z)) return versEst ? { de: a, vers: b } : { de: b, vers: a };
    }
    return null;
  };

  /** Le chat file s'asseoir à son perchoir si la salle du perchoir est à l'écran (celle du héros ou une voisine). */
  const versPerchoir = (type: TypeEvenement) => {
    const perchoir = plan.perchoirChat;
    if (type !== 'chat' || !perchoir || !visibles.has(perchoir.zone)) return null;
    const zone = zoneParId.get(perchoir.zone);
    const bords = zone && traversee(zone);
    // Il arrive par le côté d'où il peut rejoindre le perchoir sans jamais mettre une patte dans l'eau.
    const de = bords && [bords.de, bords.vers].find((p) => trajetLibre(plan, p, chemin(plan, p, perchoir)));
    return zone && de ? { zone, de, vers: perchoir as Point, perchoir } : null;
  };

  const lancerEvenement = (type: TypeEvenement) => {
    const perche = versPerchoir(type);
    const zone = perche?.zone ?? zoneEn(plan, etatHeros.x, etatHeros.z);
    const trajet = perche ?? (zone && traversee(zone));
    if (!zone || !trajet) {
      planificateur.terminer();
      return;
    }
    let vers = trajet.vers;
    if (type === 'deambulateur') {
      // Elle avance très lentement : un bout de salle seulement.
      const d = Math.hypot(vers.x - trajet.de.x, vers.z - trajet.de.z);
      const t = Math.min(1, 8 / d);
      vers = { x: trajet.de.x + (vers.x - trajet.de.x) * t, z: trajet.de.z + (vers.z - trajet.de.z) * t };
    }
    const etapes = chemin(plan, trajet.de, vers);
    const total = etapes.reduce(
      (somme, p, i) => somme + Math.hypot(p.x - (i ? etapes[i - 1].x : trajet.de.x), p.z - (i ? etapes[i - 1].z : trajet.de.z)),
      0,
    );
    acteur = {
      type,
      ...trajet.de,
      cap: 0,
      phase: 0,
      etapes,
      vitesse: { chat: 2.4, deambulateur: 0.35, agent: 1.1 }[type],
      pause: 0,
      aFaitPause: false,
      parcouru: 0,
      total,
      perchoir: perche ? { regard: perche.perchoir.regard } : undefined,
    };
    modelesActeurs[type].visible = true;
    const annonces: Record<TypeEvenement, string> = {
      chat: perche?.perchoir.annonce ?? `Un chat traverse ${zone.nom} !`,
      deambulateur: `Une visiteuse avance tranquillement avec son déambulateur dans ${zone.nom}.`,
      agent: `Un agent de sécurité fait sa ronde dans ${zone.nom}.`,
    };
    options.onAnnonce?.(annonces[type]);
  };

  /** Pauses des acteurs : le chat s'assoit à mi-chemin, l'agent s'arrête pour saluer le héros. */
  const peutEtreUnePause = (a: Acteur) => {
    if (a.aFaitPause) return;
    const regarderHeros = () => Math.atan2(etatHeros.x - a.x, etatHeros.z - a.z);
    if (a.type === 'chat' && !a.perchoir && a.parcouru >= a.total / 2) {
      a.aFaitPause = true;
      a.pause = 3.5;
      a.cap = regarderHeros();
    } else if (a.type === 'agent' && Math.hypot(etatHeros.x - a.x, etatHeros.z - a.z) < 2.5) {
      a.aFaitPause = true;
      a.pause = 1.6;
      a.cap = regarderHeros();
      options.onAnnonce?.('L’agent de sécurité te fait un petit signe.');
    }
  };

  /** Fait avancer l'acteur ; renvoie faux quand il a fini son trajet. */
  const avancerActeur = (a: Acteur, dt: number): boolean => {
    if (a.pause > 0) {
      a.pause -= dt;
      a.phase += dt * 6;
      return true;
    }
    const avant = { x: a.x, z: a.z };
    const marche = suivre(a, a.vitesse, dt, false);
    a.parcouru += Math.hypot(a.x - avant.x, a.z - avant.z);
    const cadence = a.type === 'chat' ? 16 : 7;
    if (marche) a.phase += dt * cadence;
    peutEtreUnePause(a);
    if (!marche && a.perchoir && !a.aFaitPause) {
      // Arrivé au perchoir : il s'assoit et regarde l'eau un moment.
      a.aFaitPause = true;
      a.pause = 6;
      a.cap = a.perchoir.regard;
      return true;
    }
    return marche;
  };

  const majEvenement = (dt: number) => {
    const debut = planificateur.avancer(dt, mode !== 'libre');
    if (debut) lancerEvenement(debut);
    if (!acteur) return;
    const a = acteur;
    const modele = modelesActeurs[a.type];
    if (!avancerActeur(a, dt)) {
      modele.visible = false;
      acteur = null;
      planificateur.terminer();
      ombre(VISITEURS + 1, 0, -1000, 0);
      return;
    }
    poserPersonnage(modele, a);
    if (a.type === 'chat' && a.pause > 0) modele.rotation.x = Math.sin(a.phase) * 0.12;
    ombre(VISITEURS + 1, a.x, a.z, a.type === 'chat' ? 0.6 : 1);
  };

  const majCamera = (dt: number) => {
    const sol = hauteurSol(plan, etatHeros.x, etatHeros.z);
    cibleLisse = amortir(cibleLisse, { x: etatHeros.x, y: sol + 1, z: etatHeros.z }, dt, mouvementReduit ? 30 : 4.5);
    const recul = distance * reculPortrait(camera.aspect);
    placerCamera(positionSpectateur(cibleLisse, recul), cibleLisse);
    // Le brouillard suit la distance de la caméra : net autour du héros, fondu au loin.
    brouillard.near = recul + 5;
    brouillard.far = recul + 20;
    // Murs entre la caméra et le héros : abaissés.
    blocMurs.ajuster(
      murs.map((m) => (murGenant(m, etatHeros) ? m.base + MUR_BAS : m.hauteur)),
      mouvementReduit ? 1 : Math.min(1, dt * 8),
    );
    majToits();
  };

  let temps = 0;
  const animerHalos = () => {
    mats.halo.opacity = niveau === 'leger' || mouvementReduit ? 0.45 : 0.4 + Math.sin(temps * 2.4) * 0.15;
    for (const o of oeuvres) {
      const visee = survol === o.emplacement.slug ? 1.08 : 1;
      o.echelle += (visee - o.echelle) * 0.2;
      o.groupe.scale.setScalar(o.echelle * ECHELLE_OEUVRE);
    }
  };

  const preparerInspection = (slug: string) => {
    const o = oeuvreParSlug.get(slug);
    if (!o) return;
    pivot.clear();
    const copie = o.groupe.clone();
    copie.position.set(0, 0, 0);
    copie.rotation.set(0, 0, 0);
    copie.scale.setScalar(1);
    copie.visible = true;
    // Même taille à l'écran pour toutes les œuvres : on les ramène à une sphère de 0,8 m de rayon.
    const rayon = new THREE.Box3().setFromObject(copie).getBoundingSphere(new THREE.Sphere()).radius;
    copie.scale.setScalar(rayon > 0 ? 0.8 / rayon : 1);
    const centre = new THREE.Box3().setFromObject(copie).getCenter(new THREE.Vector3());
    copie.position.sub(centre);
    pivot.add(copie);
    inspection.commande('recentrer');
    // L'œuvre quitte son socle pendant qu'on l'examine.
    afficherOeuvres();
    sale = true;
  };

  const vueSur = (slug: string) => {
    const o = oeuvreParSlug.get(slug) as (typeof oeuvres)[number];
    return vueOeuvre(o.emplacement, o.sol + o.socle - 0.8, o.emplacement.vitrine ? 2.6 : 2);
  };

  const demarrerTransition = (vers: { position: Vec3; cible: Vec3 }, nouveauMode: 'aller' | 'retour') => {
    transition.de = {
      position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      cible: cameraCible,
    };
    transition.vers = vers;
    transition.t = 0;
    mode = nouveauMode;
  };

  const majTransition = (dt: number) => {
    transition.t = mouvementReduit ? 1 : Math.min(1, transition.t + dt / DUREE_TRANSITION);
    const k = adoucir(transition.t);
    placerCamera(interpoler(transition.de.position, transition.vers.position, k), interpoler(transition.de.cible, transition.vers.cible, k));
    if (transition.t < 1) return;
    if (mode === 'aller' && inspectee) {
      mode = 'inspection';
      preparerInspection(inspectee);
    } else {
      mode = 'libre';
      heros.visible = true;
      retour = null;
      afficherOeuvres();
    }
  };

  const rendreInspection = () => {
    pivot.quaternion.copy(inspection.orientation);
    // Le zoom (molette, pincement, clavier) agit par rapport à la distance de cadrage.
    cameraInspection.position.set(0, 0, (distanceCadrage * inspection.distance) / ZOOM_DEFAUT);
    cameraInspection.lookAt(0, 0, 0);
    renderer.autoClear = false;
    renderer.clear();
    renderer.render(scene, camera);
    renderer.render(sceneVoile, cameraVoile);
    renderer.clearDepth();
    renderer.render(sceneInspection, cameraInspection);
    renderer.autoClear = true;
  };

  const appliquerQualite = (nouveau: NiveauQualite) => {
    if (nouveau === niveau) return;
    niveau = nouveau;
    renderer.setPixelRatio(1);
  };

  const horloge = new THREE.Timer();
  const boucle = () => {
    horloge.update();
    const dt = Math.min(horloge.getDelta(), 0.1);
    temps += dt;
    appliquerQualite(qualite.image(dt));
    if (mode === 'inspection') {
      if (inspection.avancer(dt)) sale = true;
      if (!sale) return; // rendu à la demande : rien ne bouge, on ne redessine pas
      sale = false;
      rendreInspection();
      return;
    }
    if (mode === 'libre') {
      majHeros(dt);
      majCamera(dt);
    } else {
      majTransition(dt);
    }
    majVisiteurs(dt);
    majEvenement(dt);
    animerHalos();
    ombre(0, etatHeros.x, etatHeros.z, heros.visible ? 1 : 0);
    ombres.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(boucle);

  // Boucle en pause quand l'onglet est caché.
  const surVisibilite = () => {
    if (document.hidden) {
      renderer.setAnimationLoop(null);
    } else {
      horloge.reset();
      renderer.setAnimationLoop(boucle);
    }
  };
  document.addEventListener('visibilitychange', surVisibilite);
  majZone();

  return {
    inspecter(slug) {
      if (!oeuvreParSlug.has(slug)) return;
      touches.clear();
      joystick.x = 0;
      joystick.z = 0;
      inspectee = slug;
      if (mode === 'inspection') {
        preparerInspection(slug);
        return;
      }
      if (mode === 'libre') retour = { position: { x: camera.position.x, y: camera.position.y, z: camera.position.z }, cible: cameraCible };
      heros.visible = false;
      survol = null;
      canvas.style.cursor = 'grab';
      demarrerTransition(vueSur(slug), 'aller');
    },
    quitterInspection() {
      if (mode === 'libre' || mode === 'retour') return;
      inspectee = null;
      pivot.clear();
      canvas.style.cursor = 'default';
      const cible = { x: etatHeros.x, y: hauteurSol(plan, etatHeros.x, etatHeros.z) + 1, z: etatHeros.z };
      demarrerTransition(retour ?? { position: positionSpectateur(cible, distance * reculPortrait(camera.aspect)), cible }, 'retour');
    },
    allerVersOeuvre(slug) {
      const o = oeuvreParSlug.get(slug);
      if (!o || mode !== 'libre') return;
      const vue = pointDeVue(o.emplacement);
      etatHeros.etapes = chemin(plan, etatHeros, vue);
      etatHeros.cibleOeuvre = slug;
    },
    joystick(x, z) {
      joystick.x = x;
      joystick.z = z;
    },
    cadrerInspection(e) {
      encombrementInspection = e;
      cadrer();
    },
    info() {
      const rendu = renderer.info?.render;
      return { appels: rendu?.calls ?? 0, triangles: rendu?.triangles ?? 0, qualite: niveau };
    },
    redimensionner(largeur, hauteur) {
      if (!largeur || !hauteur) return;
      renderer.setSize(largeur, hauteur, false);
      camera.aspect = largeur / hauteur;
      camera.updateProjectionMatrix();
      taille = { largeur, hauteur };
      cadrer();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      document.removeEventListener('visibilitychange', surVisibilite);
      canvas.removeEventListener('pointerdown', surPointeurBas);
      canvas.removeEventListener('pointermove', surPointeurBouge);
      canvas.removeEventListener('pointerup', surPointeurHaut);
      canvas.removeEventListener('pointercancel', surPointeurAnnule);
      canvas.removeEventListener('wheel', surMolette);
      window.removeEventListener('keydown', surToucheBas);
      window.removeEventListener('keyup', surToucheHaut);
      window.removeEventListener('blur', surPerteFocus);
      const geos = new Set<THREE.BufferGeometry>();
      const materiaux = new Set<THREE.Material>();
      for (const racine of [scene, sceneInspection, sceneVoile, zonesCliquables]) {
        racine.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry) geos.add(m.geometry);
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((x) => materiaux.add(x));
          else if (mat) materiaux.add(mat);
        });
      }
      geos.forEach((g) => g.dispose());
      materiaux.forEach((m) => {
        (m as THREE.MeshStandardMaterial).map?.dispose();
        m.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
}
