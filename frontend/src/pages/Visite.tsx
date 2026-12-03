import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FicheOeuvre from '../musee/components/FicheOeuvre';
import MurOeuvres from '../musee/components/MurOeuvres';
import { BOUTON, FOCUS } from '../musee/components/styles';
import { useMusee } from '../musee/hooks/useMusee';
import { useOeuvreSelectionnee } from '../musee/hooks/useOeuvreSelectionnee';
import { configMusee } from '../musee/musees';
import type { ThemeSalle } from '../musee/types';
import { basculerPleinEcran } from '../musee/visite3d/clavier';
import { construirePlan } from '../musee/visite3d/plan';
import type { SalleChargee } from '../musee/visite3d/types';
import { webglDisponible } from '../webgl';

// three.js n'est téléchargé qu'à l'ouverture de la visite.
const VisiteMusee3D = lazy(() => import('../musee/visite3d/VisiteMusee3D'));

const THEME: ThemeSalle = { fond: '#0f172a', mur: '#1e293b', accent: '#fcd34d', texte: '#f8fafc' };
const BOUTON_HUD = `cursor-pointer rounded-lg bg-black/60 px-3 py-1.5 text-sm text-white backdrop-blur hover:bg-black/80 ${FOCUS}`;

/** Page de visite 3D d'un musée, en plein écran : `/visite` (musée par défaut) ou `/visite/:musee`. */
export default function Visite() {
  const { musee: slug } = useParams();
  const musee = configMusee(slug);
  const etat = useMusee(musee);

  if (!musee || etat.statut === 'erreur') {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <h1 className="text-3xl font-bold">Musée introuvable</h1>
        {etat.statut === 'erreur' && <p className="mt-4">{etat.message}</p>}
        <Link to="/" className="mt-6 inline-block underline">
          Retour à l'accueil
        </Link>
      </div>
    );
  }

  if (etat.statut === 'chargement') {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-950 text-white">
        <h1 className="sr-only">{musee.titre}</h1>
        <p role="status">Chargement du musée…</p>
      </div>
    );
  }

  return <Contenu titre={musee.titre} salles={etat.salles} horsLigne={etat.source === 'local'} />;
}

interface ContenuProps {
  titre: string;
  salles: SalleChargee[];
  horsLigne: boolean;
}

function Contenu({ titre, salles, horsLigne }: Readonly<ContenuProps>) {
  const plan = useMemo(() => construirePlan(salles), [salles]);
  const oeuvres = useMemo(() => salles.flatMap((s) => s.oeuvres), [salles]);
  const selection = useOeuvreSelectionnee(oeuvres);
  const [en3D, setEn3D] = useState(webglDisponible);
  const [liste, setListe] = useState(false);

  // Plein écran : la page ne défile plus pendant la visite.
  useEffect(() => {
    if (!en3D) return;
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = avant;
    };
  }, [en3D]);

  const fiche = (
    <FicheOeuvre oeuvre={selection.oeuvre} chargement={selection.chargement} theme={THEME} onFermer={selection.fermer} />
  );
  const listeOeuvres = (
    <ListeOeuvres
      salles={salles}
      onOuvrir={(s) => {
        setListe(false);
        selection.ouvrir(s);
      }}
    />
  );

  if (!en3D) {
    return (
      <div className="min-h-screen bg-slate-950 px-4 py-6 text-slate-50 sm:px-8">
        <h1 className="mx-auto mb-6 max-w-6xl text-3xl font-bold">{titre}</h1>
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_16rem]">
          <div className="flex flex-col gap-6">
            <p role="alert" className="rounded border border-amber-400 bg-amber-50 p-4 text-amber-900">
              La visite 3D n'est pas disponible sur ce navigateur (WebGL désactivé). Voici les murs de chaque salle.
            </p>
            {salles.map(({ config, oeuvres: o }) => (
              <section key={config.slug} aria-label={config.salle.nom} className="rounded-2xl p-4" style={{ background: config.theme.mur }}>
                <h2 className="mb-4 text-xl font-bold">{config.salle.nom}</h2>
                <MurOeuvres
                  oeuvres={o}
                  placements={config.mur}
                  colonnes={config.colonnesMur}
                  accent={config.theme.accent}
                  onOuvrir={selection.ouvrir}
                />
              </section>
            ))}
          </div>
          {listeOeuvres}
        </div>
        {fiche}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-black text-white">
      <Suspense fallback={<p role="status" className="p-6">Chargement de la visite 3D…</p>}>
        <VisiteMusee3D
          plan={plan}
          titre={titre}
          onOuvrir={selection.ouvrir}
          onIndisponible={() => setEn3D(false)}
          pause={selection.oeuvre !== null}
        />
      </Suspense>

      <header className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1">
        <h1 className="rounded-lg bg-black/60 px-3 py-1.5 text-lg font-bold backdrop-blur">{titre}</h1>
        {horsLigne && (
          <p role="status" className="rounded-lg bg-black/60 px-3 py-1 text-xs opacity-80">
            Musée hors ligne : données enregistrées.
          </p>
        )}
      </header>

      <div className="absolute top-3 right-3 flex gap-2">
        <button type="button" aria-expanded={liste} aria-controls="liste-oeuvres" onClick={() => setListe((l) => !l)} className={BOUTON_HUD}>
          Œuvres
        </button>
        <button type="button" onClick={() => basculerPleinEcran()} className={BOUTON_HUD}>
          Plein écran (F)
        </button>
        <Link to="/" className={BOUTON_HUD}>
          Quitter
        </Link>
      </div>

      {liste && (
        <aside
          id="liste-oeuvres"
          className="absolute top-14 right-3 bottom-3 w-72 overflow-y-auto rounded-xl border border-white/15 bg-slate-900/90 p-4 shadow-2xl"
        >
          {listeOeuvres}
        </aside>
      )}
      {fiche}
    </div>
  );
}

function ListeOeuvres({ salles, onOuvrir }: Readonly<{ salles: SalleChargee[]; onOuvrir: (slug: string) => void }>) {
  return (
    <nav aria-label="Œuvres de la visite" className="flex flex-col gap-4">
      {salles.map(({ config, oeuvres }) => (
        <div key={config.slug}>
          <h2 className="mb-2 font-semibold">
            <Link to={`/salles/${config.slug}`} className="underline-offset-4 hover:underline">
              {config.salle.nom}
            </Link>
          </h2>
          <ul className="flex list-none flex-col gap-1 p-0">
            {oeuvres.map((oeuvre) => (
              <li key={oeuvre.slug}>
                <button type="button" onClick={() => onOuvrir(oeuvre.slug)} className={`${BOUTON} w-full text-left`}>
                  {oeuvre.titre}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
