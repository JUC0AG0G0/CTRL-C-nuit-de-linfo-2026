import { type KeyboardEvent, type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import AideCommandes from './AideCommandes';
import { type Visite3D, creerVisite3D } from './creerVisite3D';
import type { PlanMusee } from './types';
import Viseur from './Viseur';

interface Props {
  plan: PlanMusee;
  titre: string;
  onOuvrir: (slug: string) => void;
  /** Appelé si la scène 3D ne peut pas être créée (WebGL indisponible). */
  onIndisponible?: () => void;
}

/** Déplacement maximal (px) entre l'appui et le relâchement pour un clic. */
const SEUIL_CLIC = 6;

const mouvementReduit = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Visite du musée à la première personne. Chargée à la demande (React.lazy) :
 * three.js reste hors du bundle principal.
 */
export default function VisiteMusee3D({ plan, titre, onOuvrir, onIndisponible }: Readonly<Props>) {
  const zone = useRef<HTMLDivElement>(null);
  const visite = useRef<Visite3D | null>(null);
  const cibleRef = useRef<string | null>(null);
  const appui = useRef<{ x: number; y: number } | null>(null);
  const [cible, setCible] = useState<string | null>(null);
  const [piece, setPiece] = useState<string | null>(null);
  const [verrouille, setVerrouille] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [commencee, setCommencee] = useState(false);
  const rappels = useRef({ onOuvrir, onIndisponible });
  rappels.current = { onOuvrir, onIndisponible };

  const titres = useMemo(
    () => new Map([...plan.tableaux, ...plan.piedestaux].map((o) => [o.slug, o.titre])),
    [plan],
  );
  const noms = useMemo(() => new Map(plan.pieces.map((p) => [p.slug, p.nom])), [plan]);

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
    const verrou = () => {
      const actif = document.pointerLockElement === el;
      setVerrouille(actif);
      if (!actif) setEnCours(false);
    };
    document.addEventListener('pointerlockchange', verrou);
    return () => {
      document.removeEventListener('pointerlockchange', verrou);
      observateur?.disconnect();
      visite.current = null;
      scene.dispose();
    };
  }, [plan]);

  const commencer = () => {
    const el = zone.current;
    el?.focus();
    setEnCours(true);
    setCommencee(true);
    // Sans Pointer Lock (ou s'il est refusé), on regarde en glissant la souris.
    Promise.resolve(el?.requestPointerLock?.()).catch(() => undefined);
  };

  const ouvrir = (slug: string) => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    visite.current?.relacher();
    rappels.current.onOuvrir(slug);
  };

  const clic = (e: MouseEvent<HTMLDivElement>) => {
    const depart = appui.current;
    appui.current = null;
    if (depart && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > SEUIL_CLIC) return;
    if (verrouille) {
      if (cibleRef.current) ouvrir(cibleRef.current);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const slug =
      r.width > 0 && r.height > 0
        ? visite.current?.viser(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        : null;
    if (slug) ouvrir(slug);
    else commencer();
  };

  const bouger = (e: MouseEvent<HTMLDivElement>) => {
    if (verrouille || (e.buttons & 1) === 1) visite.current?.regarder(e.movementX, e.movementY);
  };

  const clavier = (enfoncee: boolean) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (enfoncee && e.key === 'Enter' && cibleRef.current) {
      e.preventDefault();
      ouvrir(cibleRef.current);
      return;
    }
    if (visite.current?.touche(e.code, enfoncee)) e.preventDefault();
  };

  return (
    <div
      ref={zone}
      role="application"
      aria-roledescription="visite 3D"
      aria-label={`${titre} : flèches ou ZQSD pour se déplacer, souris pour regarder, Entrée pour ouvrir l'œuvre visée`}
      tabIndex={0}
      onMouseDown={(e) => {
        appui.current = { x: e.clientX, y: e.clientY };
      }}
      onMouseMove={bouger}
      onClick={clic}
      onKeyDown={clavier(true)}
      onKeyUp={clavier(false)}
      onBlur={() => visite.current?.relacher()}
      data-testid="visite-3d"
      className="relative h-[70vh] min-h-96 cursor-crosshair overflow-hidden rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
    >
      <Viseur cible={cible ? (titres.get(cible) ?? cible) : null} salle={piece ? noms.get(piece) : null} />
      {!verrouille && !enCours && <AideCommandes onCommencer={commencer} dejaCommencee={commencee} />}
    </div>
  );
}
