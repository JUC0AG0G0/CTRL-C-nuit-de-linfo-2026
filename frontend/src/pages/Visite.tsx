import { Suspense, lazy, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { webglDisponible } from '../components/planete/Planete';
import FicheOeuvre from '../musee/components/FicheOeuvre';
import MurOeuvres from '../musee/components/MurOeuvres';
import { BOUTON } from '../musee/components/styles';
import { useMusee } from '../musee/hooks/useMusee';
import { useOeuvreSelectionnee } from '../musee/hooks/useOeuvreSelectionnee';
import { configMusee } from '../musee/musees';
import type { ThemeSalle } from '../musee/types';
import { construirePlan } from '../musee/visite3d/plan';
import type { SalleChargee } from '../musee/visite3d/types';

// three.js n'est téléchargé qu'à l'ouverture de la visite.
const VisiteMusee3D = lazy(() => import('../musee/visite3d/VisiteMusee3D'));

const THEME: ThemeSalle = { fond: '#0f172a', mur: '#1e293b', accent: '#fcd34d', texte: '#f8fafc' };

/** Page de visite 3D d'un musée : `/visite` (musée par défaut) ou `/visite/:musee`. */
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

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-slate-50 sm:px-8">
      <header className="mx-auto mb-6 max-w-6xl">
        <p className="text-sm tracking-widest text-amber-300 uppercase">Visite 3D</p>
        <h1 className="text-3xl font-bold sm:text-4xl">{musee.titre}</h1>
        <p className="mt-2 max-w-2xl opacity-85">{musee.description}</p>
        {etat.statut === 'pret' && etat.source === 'local' && (
          <p role="status" className="mt-2 text-sm opacity-70">
            Musée hors ligne : affichage des données enregistrées.
          </p>
        )}
      </header>
      {etat.statut === 'chargement' ? (
        <p role="status" className="text-center">
          Chargement du musée…
        </p>
      ) : (
        <Contenu titre={musee.titre} salles={etat.salles} />
      )}
    </div>
  );
}

function Contenu({ titre, salles }: Readonly<{ titre: string; salles: SalleChargee[] }>) {
  const plan = useMemo(() => construirePlan(salles), [salles]);
  const oeuvres = useMemo(() => salles.flatMap((s) => s.oeuvres), [salles]);
  const selection = useOeuvreSelectionnee(oeuvres);
  const [en3D, setEn3D] = useState(webglDisponible);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_16rem]">
      {en3D ? (
        <Suspense fallback={<p role="status">Chargement de la visite 3D…</p>}>
          <VisiteMusee3D plan={plan} titre={titre} onOuvrir={selection.ouvrir} onIndisponible={() => setEn3D(false)} />
        </Suspense>
      ) : (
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
      )}

      <nav aria-label="Œuvres de la visite" className="flex flex-col gap-4">
        {salles.map(({ config, oeuvres: o }) => (
          <div key={config.slug}>
            <h2 className="mb-2 font-semibold">
              <Link to={`/salles/${config.slug}`} className="underline-offset-4 hover:underline">
                {config.salle.nom}
              </Link>
            </h2>
            <ul className="flex list-none flex-col gap-1 p-0">
              {o.map((oeuvre) => (
                <li key={oeuvre.slug}>
                  <button type="button" onClick={() => selection.ouvrir(oeuvre.slug)} className={`${BOUTON} w-full text-left`}>
                    {oeuvre.titre}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <FicheOeuvre oeuvre={selection.oeuvre} chargement={selection.chargement} theme={THEME} onFermer={selection.fermer} />
    </div>
  );
}
