import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { museeDuContinent as museeCasinoDuContinent } from '../casino/musees';
import BarreCasino from '../components/casino/BarreCasino';
import PanneauMusee from '../components/casino/PanneauMusee';
import TransitionNuages, { attentePlongeon, dureeAccumulation, dureeNuages } from '../components/TransitionNuages';
import TransitionVitesse, { dureeTransition } from '../components/TransitionVitesse';
import { mouvementReduit } from '../components/mouvementReduit';
import { CONTINENTS, type ContinentId } from '../components/planete/continents';
import type { ControlePlanete } from '../components/planete/creerPlanete';
import { positionCarte } from '../components/planete/implantation';
import CarteSurprise from '../components/planete/CarteSurprise';
import type { Surprise } from '../components/planete/surprises';
import FicheMusee from '../components/planete/FicheMusee';
import { type Musee, museeDuContinent, museeParId } from '../components/planete/musees';
import { lirePseudo } from '../profil';
import { cheminInterieur, prechargerInterieur } from '../musees/interieurs';
import Planete from '../components/planete/Planete';
import { useVeille } from '../components/planete/useVeille';

/** Au-delà, les nuages du retour s'écartent même si la planète n'a pas démarré (WebGL absent, ms). */
export const ATTENTE_MAX_RETOUR = 4000;

const PAYSAGE_BAS = '(max-height: 420px) and (orientation: landscape)';

const ANIMATION = 'duration-300 ease-out motion-reduce:transition-none';

const enHex = (couleur: number) => `#${couleur.toString(16).padStart(6, '0')}`;

/** Seuls les continents qui ont un musée figurent dans la liste. */
const DESTINATIONS = CONTINENTS.flatMap((continent) => {
  const musee = museeDuContinent(continent.id);
  return musee ? [{ continent, musee }] : [];
});

export default function Exploration() {
  const location = useLocation();
  const navigate = useNavigate();
  /** Adresse du musée dans lequel on entre (plongeon puis nuages), ou null. */
  const [entree, setEntree] = useState<string | null>(null);
  const etat = location.state as { arriveeVitesse?: boolean; nuages?: boolean; musee?: string } | null;
  /** « retour » : on revient d'un musée, les nuages couvrent l'écran jusqu'à ce que la planète soit prête. */
  const [arrivee, setArrivee] = useState<'vitesse' | 'nuages' | 'retour' | null>(() => {
    if (etat?.arriveeVitesse) return 'vitesse';
    if (etat?.nuages && etat.musee) return 'retour';
    return etat?.nuages ? 'nuages' : null;
  });
  const [retourEnNuages] = useState(arrivee === 'retour');
  /** Retour depuis l'intérieur d'un musée : la planète se tourne vers lui. */
  const [museeRetour] = useState(() => (etat?.musee ? museeParId(etat.musee) : undefined));
  const controle = useRef<ControlePlanete | null>(null);
  const [pret, setPret] = useState(false);
  const [animations, setAnimations] = useState(true);
  const [reduit] = useState(mouvementReduit);
  const [pseudo] = useState(lirePseudo);
  const [choisi, setChoisi] = useState<ContinentId | null>(null);
  const [listeOuverte, setListeOuverte] = useState(false);
  const [texteVisible, setTexteVisible] = useState(true);
  const [surprise, setSurprise] = useState<Surprise | null>(null);
  const origineSurprise = useRef<HTMLElement | null>(null);
  const [museeOuvert, setMuseeOuvert] = useState<Musee | null>(null);
  /** Bouton qui a ouvert la fiche : il reprend le focus à la fermeture. */
  const declencheur = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const paysage = window.matchMedia?.(PAYSAGE_BAS);
    const ajusterListe = (e: MediaQueryListEvent) => {
      if (e.matches) setListeOuverte(false);
    };
    paysage?.addEventListener?.('change', ajusterListe);
    return () => paysage?.removeEventListener?.('change', ajusterListe);
  }, []);

  useEffect(() => {
    if (!arrivee || arrivee === 'retour') return;
    const duree = arrivee === 'vitesse' ? dureeTransition('arrivee') : dureeNuages();
    const minuteur = setTimeout(() => setArrivee(null), duree);
    return () => clearTimeout(minuteur);
  }, [arrivee]);

  const recevoirControle = useCallback((c: ControlePlanete | null) => {
    controle.current = c;
    setPret(c !== null);
  }, []);

  // Retour d'un musée : la planète se tourne vers lui (sous les nuages, elle recule depuis lui ensuite).
  useEffect(() => {
    if (!pret || !museeRetour) return;
    setChoisi(museeRetour.continent);
    if (!retourEnNuages) controle.current?.allerVers(...positionCarte(museeRetour));
  }, [pret, museeRetour, retourEnNuages]);

  useEffect(() => {
    if (arrivee !== 'retour') return;
    // Un court instant pour que la planète affiche ses premières images, ou au plus tard sans 3D.
    const minuteur = setTimeout(() => {
      // Les nuages s'écartent sur la vue plongée dans le musée, qui recule jusqu'à la planète entière.
      if (museeRetour) controle.current?.emergerDe(...positionCarte(museeRetour));
      setArrivee('nuages');
    }, pret ? 250 : ATTENTE_MAX_RETOUR);
    return () => clearTimeout(minuteur);
  }, [arrivee, pret, museeRetour]);

  // Sans geste et sans rien d'ouvert : la planète repart, puis le message d'accueil revient.
  useVeille(!museeOuvert && !surprise && !entree, {
    reprendreRotation: () => controle.current?.rotationAuto(true),
    montrerMessage: () => setTexteVisible(true),
  });

  // Dès que le visiteur fait tourner la planète, le texte du haut s'efface.
  const masquerTexte = useCallback(() => setTexteVisible(false), []);

  const ouvrirMusee = useCallback((musee: Musee, depuis: HTMLElement | null = null) => {
    declencheur.current = depuis;
    setSurprise(null);
    controle.current?.revelerSurprise(null);
    setChoisi(musee.continent);
    setTexteVisible(false);
    setMuseeOuvert(musee);
    controle.current?.allerVers(...positionCarte(musee));
  }, []);

  const auClicMusee = useCallback(
    (id: string) => {
      const musee = museeParId(id);
      if (musee) ouvrirMusee(musee);
    },
    [ouvrirMusee],
  );

  /** Entrer dans un musée : la planète plonge dessus et les nuages s'accumulent pendant le chargement. */
  const entrerDansMusee = useCallback((musee: Musee) => {
    const chemin = cheminInterieur(musee.id);
    if (!chemin) return;
    setMuseeOuvert(null);
    setTexteVisible(false);
    controle.current?.plongerVers(...positionCarte(musee));
    setEntree(chemin);
  }, []);

  useEffect(() => {
    if (!entree) return;
    let actif = true;
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    const nuagesEnPlace = new Promise<void>((fini) => {
      minuteur = setTimeout(fini, attentePlongeon() + dureeAccumulation());
    });
    // On part quand l'écran est couvert ET que le code du musée est chargé.
    void Promise.all([nuagesEnPlace, prechargerInterieur(entree)]).then(() => {
      if (actif) void navigate(entree, { state: { nuages: true } });
    });
    return () => {
      actif = false;
      clearTimeout(minuteur);
    };
  }, [entree, navigate]);

  const fermerMusee = useCallback(() => {
    setMuseeOuvert(null);
    declencheur.current?.focus();
  }, []);

  const ouvrirSurprise = useCallback((id: Surprise, depuis: HTMLElement | null = null) => {
    origineSurprise.current = depuis;
    setMuseeOuvert(null);
    setSurprise(id);
    setTexteVisible(false);
    controle.current?.revelerSurprise(id);
  }, []);

  const fermerSurprise = useCallback(() => {
    setSurprise(null);
    controle.current?.revelerSurprise(null);
    origineSurprise.current?.focus();
  }, []);

  return (
    <div className="ciel-exploration fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center">
        <Planete onControle={recevoirControle} onRotationManuelle={masquerTexte} onMusee={auClicMusee} onSurprise={ouvrirSurprise} />
      </div>

      <header
        data-testid="texte-haut"
        className={`pointer-events-none absolute inset-x-0 top-0 px-4 pt-32 text-center transition-opacity md:pt-16 xl:pt-6 [@media(max-height:420px)_and_(orientation:landscape)]:sr-only ${ANIMATION} ${
          texteVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <h1 className="jouet-titre m-0 text-4xl md:text-6xl xl:text-7xl">Le tour du monde</h1>
        <p className="jouet-pastille mx-auto mt-4 mb-0 max-w-xl bg-[var(--creme)] px-4 py-1 text-sm md:text-base">
          {pseudo && `Bonjour, ${pseudo} ! `}Fais tourner la planète et clique sur un musée pour y entrer. Psst… la
          Lune, le Soleil et les océans cachent des surprises !
        </p>
      </header>

      <div className="absolute inset-x-3 top-3 flex items-center justify-end gap-2">
        <div className="flex items-center gap-2">
          {pret && !reduit && (
            <button type="button" className="jouet-bouton px-3 py-2 text-sm"
              aria-label={animations ? 'Mettre les animations en pause' : 'Reprendre les animations'}
              onClick={() => {
                controle.current?.animationsActives(!animations);
                setAnimations(!animations);
              }}>
              {animations ? 'Pause' : 'Animer'}
            </button>
          )}
          <Link to="/connexion" className="jouet-bouton px-3 py-2 text-sm no-underline">Mon profil</Link>
        </div>
      </div>

      <button type="button" aria-label="Explorer la Lune"
        className={`lune-surprise absolute top-[35%] left-[88%] h-12 w-12 -translate-x-1/2 -translate-y-1/2 md:top-[65%] md:h-19 md:w-19 ${pret ? 'lune-surprise--3d' : ''}`}
        onClick={(e) => ouvrirSurprise('astronaute', e.currentTarget)} />
      {/* Posé sur le soleil 3D, en haut à droite (voir espace.ts). */}
      <button type="button" aria-label="Saluer le Soleil"
        className="soleil-surprise absolute top-[27%] left-[89%] h-12 w-12 -translate-x-1/2 -translate-y-1/2 md:h-20 md:w-20"
        onClick={(e) => ouvrirSurprise('soleil', e.currentTarget)} />
      <details className="absolute right-3 bottom-40 z-10 md:bottom-4 [@media(max-height:420px)_and_(orientation:landscape)]:bottom-16">
        <summary className="jouet-bouton px-3 py-2 text-sm">Explorer les océans</summary>
        <div className="jouet-panneau absolute right-0 bottom-full mb-2 grid w-48 gap-2 p-2 text-sm">
          <button type="button" className="jouet-bouton px-2 py-2"
            onClick={(e) => ouvrirSurprise('kraken', e.currentTarget)}>Océan Pacifique</button>
          <button type="button" className="jouet-bouton px-2 py-2"
            onClick={(e) => ouvrirSurprise('baleine', e.currentTarget)}>Océan Atlantique</button>
        </div>
      </details>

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
          <ul className="m-0 flex list-none gap-2 overflow-x-auto p-0 pb-1.5 md:max-h-[calc(100dvh-10rem)] md:flex-col md:overflow-y-auto">
            {DESTINATIONS.map(({ continent, musee }) => (
              <li key={continent.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={choisi === continent.id}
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

      {/* Sous la barre du haut (Pause, Mon profil). */}
      <div className="absolute top-16 right-3">
        <BarreCasino />
      </div>

      {museeOuvert && (
        <FicheMusee
          musee={museeOuvert}
          onFermer={fermerMusee}
          lienEntree={cheminInterieur(museeOuvert.id)}
          onEntrer={() => entrerDansMusee(museeOuvert)}
        >
          <PanneauMusee musee={museeCasinoDuContinent(museeOuvert.continent)} />
        </FicheMusee>
      )}
      {surprise && <CarteSurprise id={surprise} fermer={fermerSurprise} />}

      {(arrivee === 'nuages' || arrivee === 'retour') && (
        <TransitionNuages phase={arrivee === 'retour' ? 'couvert' : 'sortie'} />
      )}
      {arrivee === 'vitesse' && <TransitionVitesse phase="arrivee" />}
      {entree && <TransitionNuages phase="accumulation" attente={attentePlongeon()} />}
    </div>
  );
}
