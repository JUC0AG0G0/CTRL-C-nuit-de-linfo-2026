import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { museeDuContinent as museeCasinoDuContinent } from '../casino/musees';
import BarreCasino from '../components/casino/BarreCasino';
import PanneauMusee from '../components/casino/PanneauMusee';
import TransitionNuages, { dureeNuages } from '../components/TransitionNuages';
import { CONTINENTS, type ContinentId } from '../components/planete/continents';
import type { ControlePlanete } from '../components/planete/creerPlanete';
import FicheMusee from '../components/planete/FicheMusee';
import { type Musee, museeDuContinent, museeParId } from '../components/planete/musees';
import Planete from '../components/planete/Planete';

const ANIMATION = 'duration-300 ease-out motion-reduce:transition-none';

const enHex = (couleur: number) => `#${couleur.toString(16).padStart(6, '0')}`;

/** Chaque continent avec son musée, dans l'ordre de la liste. */
const DESTINATIONS = CONTINENTS.flatMap((continent) => {
  const musee = museeDuContinent(continent.id);
  return musee ? [{ continent, musee }] : [];
});

export default function Exploration() {
  const location = useLocation();
  const arriveeEnNuages = Boolean((location.state as { nuages?: boolean } | null)?.nuages);
  const [nuages, setNuages] = useState(arriveeEnNuages);
  const controle = useRef<ControlePlanete | null>(null);
  const [pret, setPret] = useState(false);
  const [choisi, setChoisi] = useState<ContinentId | null>(null);
  const [listeOuverte, setListeOuverte] = useState(true);
  const [texteVisible, setTexteVisible] = useState(true);
  const [museeOuvert, setMuseeOuvert] = useState<Musee | null>(null);
  /** Bouton qui a ouvert la fiche : il reprend le focus à la fermeture. */
  const declencheur = useRef<HTMLElement | null>(null);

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

  const ouvrirMusee = useCallback((musee: Musee, depuis: HTMLElement | null = null) => {
    declencheur.current = depuis;
    setChoisi(musee.continent);
    setTexteVisible(false);
    setMuseeOuvert(musee);
    controle.current?.allerVers(musee.lon, musee.lat);
  }, []);

  const auClicMusee = useCallback(
    (id: string) => {
      const musee = museeParId(id);
      if (musee) ouvrirMusee(musee);
    },
    [ouvrirMusee],
  );

  const fermerMusee = useCallback(() => {
    setMuseeOuvert(null);
    declencheur.current?.focus();
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#161a4d]">
      <div className="absolute inset-0 flex items-center justify-center">
        <Planete onControle={recevoirControle} onRotationManuelle={masquerTexte} onMusee={auClicMusee} />
      </div>

      <header
        data-testid="texte-haut"
        className={`pointer-events-none absolute inset-x-0 top-0 px-4 pt-16 text-center transition-opacity md:pt-6 ${ANIMATION} ${
          texteVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <h1 className="jouet-titre m-0 text-5xl md:text-7xl">Exploration</h1>
        <p className="jouet-pastille mx-auto mt-4 mb-0 bg-[var(--creme)] px-4 py-1 text-sm md:text-base">
          Fais tourner la planète et clique sur un musée qui brille ✨
        </p>
      </header>

      <Link to="/" className="jouet-bouton absolute top-3 left-3 px-4 py-2 text-sm no-underline">
        ← Accueil
      </Link>

      {/* Mobile : en bas, se rabat vers le bas. Ordinateur : à gauche, se rabat vers la gauche. */}
      <nav
        aria-label="Continents"
        className={`absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3 transition-transform md:inset-x-auto md:top-1/2 md:bottom-auto md:left-0 md:flex-row md:items-center md:p-0 md:pl-4 md:-translate-y-1/2 ${ANIMATION} ${
          listeOuverte ? 'translate-y-0 md:translate-x-0' : 'translate-y-[calc(100%-3.75rem)] md:-translate-x-[17.5rem]'
        }`}
      >
        <button
          type="button"
          aria-expanded={listeOuverte}
          aria-controls="liste-continents"
          aria-label={listeOuverte ? 'Masquer les continents' : 'Afficher les continents'}
          onClick={() => setListeOuverte((o) => !o)}
          className="jouet-bouton order-first flex h-10 items-center gap-2 px-4 text-sm md:order-last md:h-24 md:w-10 md:justify-center md:px-0"
        >
          <span aria-hidden="true" className="md:hidden">
            Continents {listeOuverte ? '▾' : '▴'}
          </span>
          <span aria-hidden="true" className="hidden md:inline">
            {listeOuverte ? '◀' : '▶'}
          </span>
        </button>

        <div id="liste-continents" inert={!listeOuverte} className="jouet-panneau w-full p-3 md:w-64">
          <h2 className="m-0 mb-2 px-1 text-base font-bold">🌍 Continents</h2>
          <ul className="m-0 flex list-none gap-2 overflow-x-auto p-0 pb-1.5 md:flex-col md:overflow-visible">
            {DESTINATIONS.map(({ continent, musee }) => (
              <li key={continent.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={choisi === continent.id}
                  disabled={!pret}
                  onClick={(e) => ouvrirMusee(musee, e.currentTarget)}
                  className="jouet-bouton flex w-full items-center gap-3 px-3 py-2 text-left"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-5 w-5 shrink-0 rounded-full border-2 border-[var(--encre)]"
                    style={{ backgroundColor: enHex(continent.couleur) }}
                  />
                  <span className="flex flex-col leading-tight">
                    <span className="font-bold">{continent.nom}</span>
                    <span className="text-xs font-medium opacity-75">{musee.nom}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="absolute top-3 right-3">
        <BarreCasino />
      </div>

      {museeOuvert && (
        <FicheMusee musee={museeOuvert} onFermer={fermerMusee}>
          <PanneauMusee musee={museeCasinoDuContinent(museeOuvert.continent)} />
        </FicheMusee>
      )}

      {nuages && <TransitionNuages phase="sortie" />}
    </div>
  );
}
