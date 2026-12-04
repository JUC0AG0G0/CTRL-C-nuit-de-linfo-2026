import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RetourPlanete from '../components/RetourPlanete';
import { listerParcours, type ParcoursResume } from '../parcours/api';

type Etat =
  | { statut: 'chargement' }
  | { statut: 'erreur' }
  | { statut: 'pret'; visites: ParcoursResume[] };

/** Charge les visites publiées ; `essai` permet de relancer après une erreur. */
function useVisites(essai: number): Etat {
  const [etat, setEtat] = useState<Etat>({ statut: 'chargement' });

  useEffect(() => {
    const controleur = new AbortController();
    setEtat({ statut: 'chargement' });
    listerParcours(controleur.signal)
      .then((visites) => setEtat({ statut: 'pret', visites }))
      .catch(() => {
        if (!controleur.signal.aborted) setEtat({ statut: 'erreur' });
      });
    return () => controleur.abort();
  }, [essai]);

  return etat;
}

// Liste des visites guidées : celles de l'équipe et celles publiées par une IA via le serveur MCP.
export default function ListeParcours() {
  const [essai, setEssai] = useState(0);
  const etat = useVisites(essai);

  return (
    <div className="min-h-screen bg-[#161a4d] px-4 py-10">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <header className="jouet-panneau jouet-apparition flex flex-col gap-3 p-6 md:p-8">
          <h1 className="m-0 text-3xl font-bold md:text-4xl">Visites guidées</h1>
          <p className="m-0 text-lg">Des parcours prêts à suivre, préparés par l’équipe du musée.</p>
          <p className="m-0">
            Les visites composées par un assistant IA ont chacune leur propre lien, que l’IA te donne : elles ne sont
            pas listées ici.
          </p>
          <p className="m-0">
            <Link to="/guide-ia" className="font-semibold underline">
              Compose la tienne avec une IA
            </Link>
          </p>
        </header>

        {etat.statut === 'chargement' && (
          <p className="jouet-panneau m-0 p-6 text-center" role="status">
            Chargement des visites…
          </p>
        )}
        {etat.statut === 'erreur' && (
          <section className="jouet-panneau flex flex-col items-center gap-4 p-6 text-center">
            <p className="m-0" role="alert">
              Impossible de charger les visites pour le moment.
            </p>
            <button type="button" className="jouet-bouton px-5 py-2" onClick={() => setEssai((n) => n + 1)}>
              Réessayer
            </button>
          </section>
        )}
        {etat.statut === 'pret' && etat.visites.length === 0 && (
          <p className="jouet-panneau m-0 p-6 text-center">Aucune visite publiée pour l’instant.</p>
        )}
        {etat.statut === 'pret' && etat.visites.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-4 p-0" aria-label="Visites publiées">
            {etat.visites.map((visite) => (
              <CarteVisite key={visite.slug} visite={visite} />
            ))}
          </ul>
        )}

        <RetourPlanete className="self-center" />
      </div>
    </div>
  );
}

function CarteVisite({ visite }: Readonly<{ visite: ParcoursResume }>) {
  return (
    <li className="jouet-panneau jouet-apparition flex flex-col gap-2 p-5 md:p-6">
      <h2 className="m-0 text-xl font-bold">
        <Link to={`/parcours/${encodeURIComponent(visite.slug)}`} className="underline">
          {visite.titre}
        </Link>
      </h2>
      <p className="m-0 flex flex-wrap gap-2">
        <span className="jouet-pastille bg-white">{visite.dureeMinutes} min</span>
        <span className="jouet-pastille bg-white">
          {visite.nbEtapes} {visite.nbEtapes > 1 ? 'étapes' : 'étape'}
        </span>
        {visite.source === 'mcp' && <span className="jouet-pastille bg-[var(--soleil)]">Composée par une IA</span>}
      </p>
      {visite.description && <p className="m-0">{visite.description}</p>}
    </li>
  );
}
