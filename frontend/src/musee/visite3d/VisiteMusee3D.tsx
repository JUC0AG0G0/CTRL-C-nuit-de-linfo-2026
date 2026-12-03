import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import AideCommandes from './AideCommandes';
import { basculerPleinEcran, entreeReservee, toucheIgnoree } from './clavier';
import { type Visite3D, creerVisite3D } from './creerVisite3D';
import type { PlanMusee } from './types';
import Viseur from './Viseur';

interface Props {
  plan: PlanMusee;
  titre: string;
  onOuvrir: (slug: string) => void;
  /** Appelé si la scène 3D ne peut pas être créée (WebGL indisponible). */
  onIndisponible?: () => void;
  /** Vrai quand la fiche d'une œuvre est ouverte : la visite attend. */
  pause?: boolean;
}

/** Déplacement maximal (px) entre l'appui et le relâchement pour un clic. */
const SEUIL_CLIC = 6;

const mouvementReduit = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Visite du musée à la première personne, sur toute la surface de son parent.
 * Le clavier est écouté sur toute la page : pas besoin de cliquer pour commencer.
 * Chargée à la demande (React.lazy) : three.js reste hors du bundle principal.
 */
export default function VisiteMusee3D({ plan, titre, onOuvrir, onIndisponible, pause = false }: Readonly<Props>) {
  const zone = useRef<HTMLDivElement>(null);
  const visite = useRef<Visite3D | null>(null);
  const cibleRef = useRef<string | null>(null);
  const appui = useRef<{ x: number; y: number } | null>(null);
  const [cible, setCible] = useState<string | null>(null);
  const [piece, setPiece] = useState<string | null>(null);
  const [souris, setSouris] = useState(false);
  const [aide, setAide] = useState(true);
  const rappels = useRef({ onOuvrir, onIndisponible });
  rappels.current = { onOuvrir, onIndisponible };

  const titres = useMemo(
    () => new Map([...plan.tableaux, ...plan.piedestaux].map((o) => [o.slug, o.titre])),
    [plan],
  );
  const noms = useMemo(() => new Map(plan.pieces.map((p) => [p.slug, p.nom])), [plan]);

  const ouvrir = (slug: string) => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    visite.current?.relacher();
    rappels.current.onOuvrir(slug);
  };
  const ouvrirRef = useRef(ouvrir);
  ouvrirRef.current = ouvrir;

  // Scène three.js, redimensionnée à la volée.
  useEffect(() => {
    const el = zone.current;
    if (!el) return;
    let scene: Visite3D;
    try {
      scene = creerVisite3D(el, plan, {
        onCible: (slug) => {
          cibleRef.current = slug;
          setCible(slug);
        },
        onPiece: setPiece,
        mouvementReduit: mouvementReduit(),
      });
    } catch {
      rappels.current.onIndisponible?.();
      return;
    }
    visite.current = scene;
    const ajuster = () => scene.redimensionner(el.clientWidth, el.clientHeight);
    ajuster();
    const observateur = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ajuster);
    observateur?.observe(el);
    window.addEventListener('resize', ajuster);
    const verrou = () => setSouris(document.pointerLockElement === el);
    document.addEventListener('pointerlockchange', verrou);
    return () => {
      document.removeEventListener('pointerlockchange', verrou);
      window.removeEventListener('resize', ajuster);
      observateur?.disconnect();
      visite.current = null;
      scene.dispose();
    };
  }, [plan]);

  // Clavier sur toute la page, sauf pendant la fiche ou dans un champ de saisie.
  useEffect(() => {
    if (pause) {
      visite.current?.relacher();
      return;
    }
    // Retour de la fiche : la scène reprend le focus, on repart tout de suite.
    zone.current?.focus({ preventScroll: true });
    const clavier = (enfoncee: boolean) => (e: KeyboardEvent) => {
      if (toucheIgnoree(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (enfoncee && e.key === 'Enter') {
        if (cibleRef.current && !entreeReservee(e.target)) {
          e.preventDefault();
          ouvrirRef.current(cibleRef.current);
        }
        return;
      }
      if (enfoncee && e.code === 'KeyF' && !e.repeat) {
        basculerPleinEcran();
        return;
      }
      if (visite.current?.touche(e.code, enfoncee)) e.preventDefault();
    };
    const bas = clavier(true);
    const haut = clavier(false);
    const relacher = () => visite.current?.relacher();
    window.addEventListener('keydown', bas);
    window.addEventListener('keyup', haut);
    window.addEventListener('blur', relacher);
    return () => {
      window.removeEventListener('keydown', bas);
      window.removeEventListener('keyup', haut);
      window.removeEventListener('blur', relacher);
    };
  }, [pause]);

  const capturerSouris = () => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    else Promise.resolve(zone.current?.requestPointerLock?.()).catch(() => undefined);
  };

  const clic = (e: MouseEvent<HTMLDivElement>) => {
    const depart = appui.current;
    appui.current = null;
    if (depart && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > SEUIL_CLIC) return;
    if (souris) {
      if (cibleRef.current) ouvrir(cibleRef.current);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const slug = visite.current?.viser(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (slug) ouvrir(slug);
  };

  const bouger = (e: MouseEvent<HTMLDivElement>) => {
    if (souris || (e.buttons & 1) === 1) visite.current?.regarder(e.movementX, e.movementY);
  };

  return (
    <div
      ref={zone}
      role="application"
      aria-roledescription="visite 3D"
      aria-label={`${titre} : flèches ou ZQSD pour se déplacer, glisser la souris pour regarder, Entrée pour ouvrir l'œuvre visée`}
      tabIndex={-1}
      onMouseDown={(e) => {
        appui.current = { x: e.clientX, y: e.clientY };
      }}
      onMouseMove={bouger}
      onClick={clic}
      data-testid="visite-3d"
      className="relative h-full w-full cursor-grab overflow-hidden outline-none select-none active:cursor-grabbing"
    >
      <Viseur cible={cible ? (titres.get(cible) ?? cible) : null} salle={piece ? noms.get(piece) : null} />
      <AideCommandes ouverte={aide} onBasculer={() => setAide((a) => !a)} souris={souris} onCapturerSouris={capturerSouris} />
    </div>
  );
}
