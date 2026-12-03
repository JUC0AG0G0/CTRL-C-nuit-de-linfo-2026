import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import TransitionNuages, { dureeNuages } from '../components/TransitionNuages';
import { CONTINENTS, type Continent, type ContinentId, centreContinent } from '../components/planete/continents';
import type { ControlePlanete } from '../components/planete/creerPlanete';
import Planete from '../components/planete/Planete';

const PANNEAU = 'rounded-2xl border border-white/15 bg-indigo-950/70 shadow-xl backdrop-blur';
const BOUTON =
  'cursor-pointer rounded-lg border border-white/10 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-not-allowed disabled:opacity-40';
const ANIMATION = 'duration-300 ease-out motion-reduce:transition-none';

const enHex = (couleur: number) => `#${couleur.toString(16).padStart(6, '0')}`;

export default function Exploration() {
  const location = useLocation();
  const arriveeEnNuages = Boolean((location.state as { nuages?: boolean } | null)?.nuages);
  const [nuages, setNuages] = useState(arriveeEnNuages);
  const controle = useRef<ControlePlanete | null>(null);
  const [pret, setPret] = useState(false);
  const [choisi, setChoisi] = useState<ContinentId | null>(null);
  const [listeOuverte, setListeOuverte] = useState(true);
  const [texteVisible, setTexteVisible] = useState(true);

  // Les nuages de la page d'accueil s'écartent, puis disparaissent.
  useEffect(() => {
    if (!nuages) return;
    const minuteur = setTimeout(() => setNuages(false), dureeNuages());
    return () => clearTimeout(minuteur);
  }, [nuages]);

  const recevoirControle = useCallback((c: ControlePlanete | null) => {
    controle.current = c;
    setPret(c !== null);
  }, []);

  // Dès que le visiteur fait tourner la planète, le texte du haut s'efface.
  const masquerTexte = useCallback(() => setTexteVisible(false), []);

  const choisir = (continent: Continent) => {
    setChoisi(continent.id);
    setTexteVisible(false);
    const [lon, lat] = centreContinent(continent);
    controle.current?.allerVers(lon, lat);
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0d1028] font-sans text-white">
      <div className="absolute inset-0 flex items-center justify-center">
        <Planete onControle={recevoirControle} onRotationManuelle={masquerTexte} />
      </div>

      <header
        data-testid="texte-haut"
        className={`pointer-events-none absolute inset-x-0 top-0 px-4 pt-14 text-center transition-opacity md:pt-6 ${ANIMATION} ${
          texteVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <h1 className="m-0 text-4xl font-extrabold tracking-tight drop-shadow-lg md:text-6xl">Exploration</h1>
        <p className="mx-auto mt-2 mb-0 max-w-xl text-sm text-indigo-100 drop-shadow-lg md:text-base">
          Faites glisser la planète ou choisissez un continent.
        </p>
      </header>

      <Link
        to="/"
        className={`${PANNEAU} absolute top-3 left-3 px-3 py-2 text-sm text-white no-underline hover:bg-indigo-900/80`}
      >
        ← Accueil
      </Link>

      {/* Mobile : en bas, se rabat vers le bas. Ordinateur : à gauche, se rabat vers la gauche. */}
      <nav
        aria-label="Continents"
        className={`absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3 transition-transform md:inset-x-auto md:top-1/2 md:bottom-auto md:left-0 md:flex-row md:items-center md:p-0 md:pl-4 md:-translate-y-1/2 ${ANIMATION} ${
          listeOuverte ? 'translate-y-0 md:translate-x-0' : 'translate-y-[calc(100%-3.5rem)] md:-translate-x-[16.5rem]'
        }`}
      >
        <button
          type="button"
          aria-expanded={listeOuverte}
          aria-controls="liste-continents"
          aria-label={listeOuverte ? 'Masquer les continents' : 'Afficher les continents'}
          onClick={() => setListeOuverte((o) => !o)}
          className={`${PANNEAU} order-first cursor-pointer text-white hover:bg-indigo-900/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 flex h-9 items-center gap-2 px-4 text-sm md:order-last md:h-24 md:w-9 md:justify-center md:rounded-l-none md:px-0`}
        >
          <span aria-hidden="true" className="md:hidden">
            Continents {listeOuverte ? '▾' : '▴'}
          </span>
          <span aria-hidden="true" className="hidden md:inline">
            {listeOuverte ? '◀' : '▶'}
          </span>
        </button>

        <div id="liste-continents" inert={!listeOuverte} className={`${PANNEAU} box-border w-full p-3 md:w-60`}>
          <h2 className="m-0 mb-2 text-xs font-semibold tracking-widest text-indigo-200 uppercase">Continents</h2>
          <ul className="m-0 flex list-none gap-2 overflow-x-auto p-0 md:flex-col md:overflow-visible">
            {CONTINENTS.map((c) => (
              <li key={c.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={choisi === c.id}
                  disabled={!pret}
                  onClick={() => choisir(c)}
                  className={`${BOUTON} flex w-full items-center gap-3 px-3 py-2 text-left text-sm aria-pressed:bg-amber-300 aria-pressed:text-indigo-950`}
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 shrink-0 rounded-sm ring-1 ring-white/40"
                    style={{ backgroundColor: enHex(c.couleur) }}
                  />
                  {c.nom}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {nuages && <TransitionNuages phase="sortie" />}
    </div>
  );
}
