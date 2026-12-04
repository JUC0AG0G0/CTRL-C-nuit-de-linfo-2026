import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import TransitionNuages, { type PhaseNuages, dureeAccumulation, dureeNuages } from '../../components/TransitionNuages';
import { prechargerPlanete } from '../interieurs';
import CartelOeuvre from './CartelOeuvre';
import DefiDetective from './DefiDetective';
import type { ControleMusee, InfoRendu } from './creerScene';
import type { InterieurMusee } from './definition';
import { creerEnquete } from './data-detective';
import { zoneEn } from './deplacement';
import { encombrement } from './cadrage';
import Joystick from './Joystick';
import SceneMusee from './SceneMusee';
import type { Oeuvre } from './types';

const ANIMATION = 'duration-300 ease-out motion-reduce:transition-none';
/** Durée d'affichage d'une annonce (ms). */
export const DUREE_ANNONCE = 5000;
/** Au-delà, les nuages s'écartent même si la 3D n'a pas démarré (WebGL absent). */
export const ATTENTE_MAX_CHARGEMENT = 4000;

interface Props {
  musee: InterieurMusee;
}

/** Page d'un intérieur de musée : scène 3D, liste des œuvres, cartel et retour vers la planète. */
export default function PageInterieur({ musee }: Readonly<Props>) {
  const { plan, oeuvres } = musee;
  const { search, state } = useLocation();
  const navigate = useNavigate();
  /** Sortie vers la planète : les nuages s'accumulent, puis on change de page sous leur couverture. */
  const [sortie, setSortie] = useState(false);
  /** Arrivée depuis la planète : les nuages couvrent l'écran jusqu'à ce que la scène soit prête. */
  const [rideau, setRideau] = useState<PhaseNuages | null>(() =>
    (state as { nuages?: boolean } | null)?.nuages ? 'couvert' : null,
  );
  const [perf] = useState(() => new URLSearchParams(search).has('perf'));
  const controle = useRef<ControleMusee | null>(null);
  const [pret, setPret] = useState(false);
  const [zone, setZone] = useState(() => zoneEn(plan, plan.depart.x, plan.depart.z)?.nom ?? '');
  const [annonce, setAnnonce] = useState('');
  /** La liste des œuvres reste repliée à l'arrivée : la 3D d'abord. */
  const [listeOuverte, setListeOuverte] = useState(false);
  const [inspectee, setInspectee] = useState<Oeuvre | null>(null);
  const [enRoute, setEnRoute] = useState<string | null>(null);
  const [stats, setStats] = useState<InfoRendu | null>(null);
  /** Bouton qui a ouvert le cartel : il reprend le focus à la fermeture. */
  const declencheur = useRef<HTMLElement | null>(null);
  const racine = useRef<HTMLDivElement>(null);

  const recevoirControle = useCallback((c: ControleMusee | null) => {
    controle.current = c;
    setPret(c !== null);
  }, []);

  const ouvrir = useCallback((oeuvre: Oeuvre) => {
    setEnRoute(null);
    setInspectee(oeuvre);
    controle.current?.inspecter(oeuvre.slug);
  }, []);

  const fermer = useCallback(() => {
    setInspectee(null);
    controle.current?.quitterInspection();
    declencheur.current?.focus();
    declencheur.current = null;
  }, []);

  const parSlug = useCallback(
    (slug: string) => {
      const oeuvre = oeuvres.find((o) => o.slug === slug);
      if (oeuvre) ouvrir(oeuvre);
    },
    [oeuvres, ouvrir],
  );

  const clicSurOeuvre = useCallback(
    (slug: string) => {
      declencheur.current = null;
      parSlug(slug);
    },
    [parSlug],
  );

  /** Depuis la liste : le personnage marche jusqu'à l'œuvre, puis le cartel s'ouvre (directement sans 3D). */
  const choisir = (oeuvre: Oeuvre, bouton: HTMLElement) => {
    declencheur.current = bouton;
    if (controle.current && !inspectee) {
      setEnRoute(oeuvre.slug);
      controle.current.allerVersOeuvre(oeuvre.slug);
    } else {
      ouvrir(oeuvre);
    }
  };

  const direction = useCallback((x: number, z: number) => controle.current?.joystick(x, z), []);
  const enquete = creerEnquete(musee.id, oeuvres);
  const dialogueId = `enquete-${musee.id}`;
  const ouvrirEnquete = useCallback(
    () => document.querySelector<HTMLDialogElement>(`#enquete-${musee.id}`)?.showModal(),
    [musee.id],
  );
  const entreeCatalogue = enquete?.catalogue.find(({ slug }) => slug === inspectee?.slug);

  // Les nuages restent tant que la scène n'est pas prête, puis s'écartent et disparaissent.
  useEffect(() => {
    if (!rideau) return;
    let delai = dureeNuages();
    if (rideau === 'couvert') delai = pret ? 250 : ATTENTE_MAX_CHARGEMENT;
    const minuteur = setTimeout(() => setRideau(rideau === 'couvert' ? 'sortie' : null), delai);
    return () => clearTimeout(minuteur);
  }, [rideau, pret]);

  useEffect(() => {
    if (!sortie) return;
    let actif = true;
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    const nuagesEnPlace = new Promise<void>((fini) => {
      minuteur = setTimeout(fini, dureeAccumulation());
    });
    // On part quand l'écran est couvert ET que le code de la planète est chargé.
    void Promise.all([nuagesEnPlace, prechargerPlanete()]).then(() => {
      if (actif) void navigate('/', { state: { musee: musee.id, nuages: true } });
    });
    return () => {
      actif = false;
      clearTimeout(minuteur);
    };
  }, [sortie, musee.id, navigate]);

  // L'œuvre inspectée se centre dans la place que laissent le cartel et la liste (mesurés après leur animation).
  useEffect(() => {
    if (!inspectee || !pret) return;
    const mesurer = () => {
      const el = racine.current;
      if (!el) return;
      const origine = el.getBoundingClientRect();
      const panneaux = [...el.querySelectorAll('[data-panneau]')].map((p) => {
        const r = p.getBoundingClientRect();
        return { left: r.left - origine.left, right: r.right - origine.left, top: r.top - origine.top, bottom: r.bottom - origine.top };
      });
      controle.current?.cadrerInspection(encombrement(origine.width, origine.height, panneaux));
    };
    mesurer();
    const minuteur = setTimeout(mesurer, 350);
    window.addEventListener('resize', mesurer);
    return () => {
      clearTimeout(minuteur);
      window.removeEventListener('resize', mesurer);
    };
  }, [inspectee, listeOuverte, pret]);

  // Les annonces s'effacent d'elles-mêmes.
  useEffect(() => {
    if (!annonce) return;
    const minuteur = setTimeout(() => setAnnonce(''), DUREE_ANNONCE);
    return () => clearTimeout(minuteur);
  }, [annonce]);

  // Mode mesure (?perf) : appels de dessin et triangles, une fois par seconde.
  useEffect(() => {
    if (!perf) return;
    const minuteur = setInterval(() => setStats(controle.current?.info() ?? null), 1000);
    return () => clearInterval(minuteur);
  }, [perf]);

  const phaseNuages: PhaseNuages | null = sortie ? 'accumulation' : rideau;

  return (
    <div ref={racine} className="ciel-exploration fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 z-0 flex items-center justify-center">
        <SceneMusee
          plan={plan}
          sculptures={musee.sculptures}
          decor={musee.decor}
          onControle={recevoirControle}
          onOeuvre={clicSurOeuvre}
          onArrivee={parSlug}
          onZone={setZone}
          onAnnonce={setAnnonce}
          onFondClique={fermer}
        />
      </div>

      <header
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 px-4 pt-32 text-center transition-opacity md:pt-4 ${ANIMATION} ${
          inspectee ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <h1 className="jouet-titre m-0 text-4xl md:text-5xl">{musee.nom}</h1>
        <p className="jouet-pastille mx-auto mt-3 mb-0 hidden bg-[var(--creme)] px-4 py-1 text-sm md:inline-block">
          Marche avec ZQSD ou les flèches, et clique sur une œuvre qui brille ✨
        </p>
      </header>

      <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
        <Link
          to="/"
          state={{ musee: musee.id }}
          onClick={(e) => {
            e.preventDefault();
            setSortie(true);
          }}
          className="jouet-bouton px-3 py-2 text-sm no-underline"
        >
          ← <span className="hidden sm:inline">Retour à la </span>planète
        </Link>
      </div>

      {/* Sous le défi Data Detective, qui occupe le coin en haut à droite. */}
      <p className="jouet-pastille absolute top-60 right-3 z-10 m-0 bg-[var(--creme)] text-sm md:top-48 md:right-4">
        <span aria-hidden="true">📍 </span>Tu es dans {zone}
      </p>

      {/* Mobile : en bas, se rabat vers le bas. Ordinateur : à gauche, se rabat vers la gauche. */}
      <nav
        aria-label="Œuvres du musée"
        className={`absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 p-3 transition-transform md:inset-x-auto md:top-1/2 md:bottom-auto md:left-0 md:flex-row md:items-center md:p-0 md:pl-4 md:-translate-y-1/2 ${ANIMATION} ${
          listeOuverte ? 'translate-y-0 md:translate-x-0' : 'translate-y-[calc(100%-3.75rem)] md:-translate-x-[19.5rem]'
        }`}
      >
        <button
          type="button"
          aria-expanded={listeOuverte}
          aria-controls="liste-oeuvres"
          aria-label={listeOuverte ? 'Masquer les œuvres' : 'Afficher les œuvres'}
          onClick={() => setListeOuverte((o) => !o)}
          className="jouet-bouton order-first flex h-10 items-center gap-2 px-4 text-sm md:order-last md:h-24 md:w-10 md:justify-center md:px-0"
        >
          <span aria-hidden="true" className="md:hidden">
            Œuvres {listeOuverte ? '▾' : '▴'}
          </span>
          <span aria-hidden="true" className="hidden md:inline">
            {listeOuverte ? '◀' : '▶'}
          </span>
        </button>

        <div id="liste-oeuvres" inert={!listeOuverte} data-panneau className="jouet-panneau w-full p-3 md:w-72">
          <h2 className="m-0 mb-2 px-1 text-base font-bold">🖼️ Œuvres du musée</h2>
          <ul className="m-0 flex list-none gap-2 overflow-x-auto p-0 pb-1.5 md:max-h-[calc(100dvh-10rem)] md:flex-col md:overflow-y-auto">
            {oeuvres.map((oeuvre) => (
              <li key={oeuvre.slug} className="shrink-0 md:shrink">
                <button
                  type="button"
                  aria-pressed={inspectee?.slug === oeuvre.slug}
                  onClick={(e) => choisir(oeuvre, e.currentTarget)}
                  className="jouet-bouton flex w-56 items-center gap-2 px-2 py-2 text-left md:w-full"
                >
                  <span className="jouet-pastille shrink-0 bg-[var(--soleil)] text-xs">{oeuvre.annee}</span>
                  <span className="text-xs leading-tight font-semibold">
                    {oeuvre.titre}
                    {enRoute === oeuvre.slug && <span className="block font-normal opacity-75">J’y vais…</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {pret && !inspectee && <Joystick onDirection={direction} />}

      {inspectee && (
        <CartelOeuvre
          oeuvre={inspectee}
          onFermer={fermer}
          tourne={pret}
          referenceInventaire={entreeCatalogue?.reference}
          referenceManquante={enquete?.cibleSlug === inspectee.slug}
          onOuvrirEnquete={ouvrirEnquete}
        />
      )}

      {enquete && <DefiDetective key={dialogueId} enquete={enquete} nomMusee={musee.nom} />}

      <p
        role="status"
        aria-live="polite"
        className={`jouet-pastille pointer-events-none absolute top-72 left-1/2 z-10 m-0 -translate-x-1/2 bg-[var(--creme)] px-4 py-1 text-sm transition-opacity md:top-auto md:bottom-6 ${ANIMATION} ${
          annonce && !inspectee ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {annonce}
      </p>

      {phaseNuages && <TransitionNuages phase={phaseNuages} />}

      {perf && stats && (
        <p className="jouet-pastille absolute right-3 bottom-3 m-0 bg-white font-mono text-xs">
          {stats.appels} appels · {Math.round(stats.triangles / 1000)} k triangles · {stats.qualite}
        </p>
      )}
    </div>
  );
}
