import { Link, useParams } from 'react-router-dom';
import SalleMusee from '../musee/components/SalleMusee';
import { BOUTON } from '../musee/components/styles';
import { MUSEES } from '../musee/musees';
import { useSalle } from '../musee/hooks/useSalle';

/** Page d'une salle du musée : `/salles/:slug`. */
export default function Salle() {
  const { slug } = useParams();
  const etat = useSalle(slug);

  if (etat.statut === 'chargement') {
    return (
      <p role="status" className="p-8 text-center">
        Chargement de la salle…
      </p>
    );
  }

  if (etat.statut === 'introuvable') {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <h1 className="text-3xl font-bold">Salle introuvable</h1>
        <p className="mt-4">{etat.message}</p>
        <Link to="/" className="mt-6 inline-block underline">
          Retour à l'accueil
        </Link>
      </div>
    );
  }

  const musee = MUSEES.find((m) => m.salles.some((s) => s.salle === etat.config.slug));
  const lien = musee && (
    <Link to={`/visite/${musee.slug}`} className={BOUTON}>
      Visiter en 3D
    </Link>
  );
  return <SalleMusee config={etat.config} salle={etat.salle} oeuvres={etat.oeuvres} source={etat.source} actions={lien} />;
}
