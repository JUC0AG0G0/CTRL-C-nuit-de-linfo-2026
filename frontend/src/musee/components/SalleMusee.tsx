import { type ReactNode, Suspense, lazy, useState } from 'react';
import type { Source } from '../api';
import { useOeuvreSelectionnee } from '../hooks/useOeuvreSelectionnee';
import type { ConfigSalle, Oeuvre, SalleResume, Vue } from '../types';
import BasculeVue from './BasculeVue';
import FicheOeuvre from './FicheOeuvre';
import MurOeuvres from './MurOeuvres';

// three.js n'est téléchargé que si le visiteur ouvre la vue 3D.
const ScenePiedestaux3D = lazy(() => import('./ScenePiedestaux3D'));

interface Props {
  config: ConfigSalle;
  salle: SalleResume;
  oeuvres: readonly Oeuvre[];
  source?: Source;
  vueInitiale?: Vue;
  /** Liens ou boutons ajoutés dans l'en-tête (ex. vers la visite 3D). */
  actions?: ReactNode;
}

/** Une salle complète du musée : en-tête, mur 2D ou vue 3D, et fiche détail. */
export default function SalleMusee({ config, salle, oeuvres, source = 'api', vueInitiale = 'mur', actions }: Readonly<Props>) {
  const { theme } = config;
  const avec3D = config.objets3D.length > 0;
  const [vue, setVue] = useState<Vue>(avec3D ? vueInitiale : 'mur');
  const selection = useOeuvreSelectionnee(oeuvres);

  return (
    <div className="min-h-screen px-4 py-8 sm:px-8" style={{ background: theme.fond, color: theme.texte }}>
      <header className="mx-auto mb-8 flex max-w-6xl flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-widest" style={{ color: theme.accent }}>
            Salle · {salle.theme}
          </p>
          <h1 className="text-3xl font-bold sm:text-4xl">{salle.nom}</h1>
          <p className="mt-2 max-w-2xl opacity-85">{salle.description}</p>
          {source === 'local' && (
            <p role="status" className="mt-2 text-sm opacity-70">
              Musée hors ligne : affichage des données enregistrées.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <BasculeVue vue={vue} onChanger={setVue} avec3D={avec3D} />
        </div>
      </header>

      <section aria-label={vue === 'mur' ? 'Mur des œuvres' : 'Œuvres en 3D'} className="mx-auto max-w-6xl rounded-2xl p-4 sm:p-8" style={{ background: theme.mur }}>
        {vue === 'mur' ? (
          <MurOeuvres
            oeuvres={oeuvres}
            placements={config.mur}
            colonnes={config.colonnesMur}
            accent={theme.accent}
            onOuvrir={selection.ouvrir}
          />
        ) : (
          <Suspense fallback={<p role="status">Chargement de la vue 3D…</p>}>
            <ScenePiedestaux3D objets={config.objets3D} oeuvres={oeuvres} theme={theme} onOuvrir={selection.ouvrir} />
          </Suspense>
        )}
      </section>

      <FicheOeuvre oeuvre={selection.oeuvre} chargement={selection.chargement} theme={theme} onFermer={selection.fermer} />
    </div>
  );
}
