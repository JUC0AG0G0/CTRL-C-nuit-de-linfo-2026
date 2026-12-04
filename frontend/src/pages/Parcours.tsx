import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import RetourPlanete from '../components/RetourPlanete';
import { chargerParcours, type Etape, ParcoursIntrouvable, type ParcoursDetail } from '../parcours/api';

type Etat =
  | { statut: 'chargement' }
  | { statut: 'introuvable' }
  | { statut: 'erreur' }
  | { statut: 'pret'; parcours: ParcoursDetail };

/** Charge la visite depuis l'API ; `essai` permet de relancer après une erreur. */
function useParcours(slug: string, essai: number): Etat {
  const [etat, setEtat] = useState<Etat>({ statut: 'chargement' });

  useEffect(() => {
    const controleur = new AbortController();
    setEtat({ statut: 'chargement' });
    chargerParcours(slug, controleur.signal)
      .then((parcours) => setEtat({ statut: 'pret', parcours }))
      .catch((erreur: unknown) => {
        if (controleur.signal.aborted) return;
        setEtat({ statut: erreur instanceof ParcoursIntrouvable ? 'introuvable' : 'erreur' });
      });
    return () => controleur.abort();
  }, [slug, essai]);

  return etat;
}

// Page d'une visite guidée : celles du musée comme celles composées par un assistant IA.
export default function Parcours() {
  const { slug = '' } = useParams();
  const [essai, setEssai] = useState(0);
  const etat = useParcours(slug, essai);

  return (
    <div className="min-h-screen bg-[#161a4d] px-4 py-10">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {etat.statut === 'chargement' && <Message titre="Visite guidée" texte="Chargement de la visite…" role="status" />}
        {etat.statut === 'introuvable' && (
          <Message titre="Visite introuvable" texte="Ce lien ne correspond à aucune visite. Elle a peut-être été retirée." />
        )}
        {etat.statut === 'erreur' && (
          <Message titre="Visite guidée" texte="Impossible de charger la visite pour le moment." role="alert">
            <button type="button" className="jouet-bouton px-5 py-2" onClick={() => setEssai((n) => n + 1)}>
              Réessayer
            </button>
          </Message>
        )}
        {etat.statut === 'pret' && <Visite parcours={etat.parcours} />}
        <nav aria-label="Suite de la visite" className="flex flex-wrap justify-center gap-3">
          <Link to="/parcours" className="jouet-bouton px-4 py-2 font-semibold no-underline">
            Toutes les visites
          </Link>
          <RetourPlanete />
        </nav>
      </div>
    </div>
  );
}

function Message({
  titre,
  texte,
  role,
  children,
}: Readonly<{ titre: string; texte: string; role?: 'status' | 'alert'; children?: React.ReactNode }>) {
  return (
    <section className="jouet-panneau flex flex-col items-center gap-4 p-8 text-center">
      <h1 className="m-0 text-3xl font-bold">{titre}</h1>
      <p className="m-0" role={role}>
        {texte}
      </p>
      {children}
    </section>
  );
}

function Visite({ parcours }: Readonly<{ parcours: ParcoursDetail }>) {
  return (
    <>
      <header className="jouet-panneau jouet-apparition flex flex-col gap-3 p-6 md:p-8">
        <h1 className="m-0 text-3xl font-bold md:text-4xl">{parcours.titre}</h1>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Informations sur la visite">
          <li className="jouet-pastille bg-white">{parcours.dureeMinutes} min</li>
          <li className="jouet-pastille bg-white">
            {parcours.nbEtapes} {parcours.nbEtapes > 1 ? 'étapes' : 'étape'}
          </li>
          {parcours.source === 'mcp' && <li className="jouet-pastille bg-[var(--soleil)]">Composée par une IA</li>}
        </ul>
        {parcours.description && <p className="m-0 text-lg">{parcours.description}</p>}
      </header>
      <ol className="m-0 flex list-none flex-col gap-5 p-0" aria-label="Étapes de la visite">
        {parcours.etapes.map((etape) => (
          <CarteEtape key={etape.ordre} etape={etape} />
        ))}
      </ol>
    </>
  );
}

function CarteEtape({ etape }: Readonly<{ etape: Etape }>) {
  const { oeuvre } = etape;
  return (
    <li className="jouet-panneau jouet-apparition flex gap-4 p-5 md:p-6">
      <span
        aria-hidden="true"
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[3px] border-[var(--encre)] bg-[var(--soleil)] text-xl font-bold"
      >
        {etape.ordre}
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="m-0 text-xl font-bold">
          <span className="sr-only">Étape {etape.ordre} : </span>
          {oeuvre.titre}
        </h2>
        <p className="m-0 flex flex-wrap gap-2">
          {oeuvre.annee !== null && <span className="jouet-pastille bg-white">{oeuvre.annee}</span>}
          {oeuvre.salle && <span className="jouet-pastille bg-white">Salle « {oeuvre.salle.nom} »</span>}
        </p>
        {etape.commentaire && <p className="m-0 text-lg font-semibold">{etape.commentaire}</p>}
        {/* Le commentaire du guide reprend souvent le résumé : pas de doublon. */}
        {oeuvre.resume && !etape.commentaire.includes(oeuvre.resume) && <p className="m-0">{oeuvre.resume}</p>}
      </div>
    </li>
  );
}
