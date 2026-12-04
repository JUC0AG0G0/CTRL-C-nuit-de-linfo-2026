import { Link, useNavigate } from 'react-router-dom';
import { PRIX_ENTREE_MUSEE } from '../../casino/economie.config';
import type { Musee } from '../../casino/musees';
import { useCasino } from '../../casino/sauvegarde/CasinoContext';

interface Props {
  musee: Musee | undefined;
}

/** Jeu du musée et accès à sa salle : « Bientôt », « Entrer (prix) » ou « Visiter » s'il est déjà débloqué. */
export default function PanneauMusee({ musee }: Readonly<Props>) {
  if (!musee) return null;
  return (
    <section aria-label="Jeu du musée" className="mt-4 rounded-2xl border-2 border-[var(--encre)] bg-white p-3">
      <h3 className="m-0 text-lg font-bold">
        <span aria-hidden="true">🎲 </span>
        {musee.jeu}
      </h3>
      <p className="mt-1 mb-3 text-sm leading-snug">{musee.exposition}</p>
      {musee.disponible ? <AccesMusee musee={musee} /> : <span className="jouet-pastille text-sm">Bientôt</span>}
    </section>
  );
}

function AccesMusee({ musee }: Readonly<{ musee: Musee }>) {
  const { solde, museesDebloques, debloquerMusee } = useCasino();
  const navigate = useNavigate();
  const chemin = `/musees/${musee.slug}`;

  if (museesDebloques.includes(musee.slug)) {
    return (
      <Link to={chemin} className="jouet-bouton inline-block px-4 py-2 no-underline">
        Visiter
      </Link>
    );
  }

  const prix = PRIX_ENTREE_MUSEE[musee.slug];
  const manque = prix - solde;
  const entrer = () => {
    if (debloquerMusee(musee.slug)) void navigate(chemin);
  };

  return (
    <>
      <button type="button" disabled={manque > 0} onClick={entrer} className="jouet-bouton px-4 py-2">
        {prix === 0 ? 'Entrer (gratuit)' : `Entrer (${prix} tokens)`}
      </button>
      {manque > 0 && <p className="mt-2 mb-0 text-sm font-semibold">{`Il te manque ${manque} tokens`}</p>}
    </>
  );
}
