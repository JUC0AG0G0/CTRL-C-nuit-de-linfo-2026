import { Navigate, useParams } from 'react-router-dom';
import BarreCasino from '../../components/casino/BarreCasino';
import RetourPlanete from '../../components/RetourPlanete';
import { COMPOSANTS_JEUX } from '../../casino/jeux';
import { museeParSlug } from '../../casino/musees';
import { useCasino } from '../../casino/sauvegarde/CasinoContext';

/**
 * Salle d'un musée du casino, version 2D : son exposition, puis son jeu.
 * Point d'entrée unique d'un musée : plus tard, la même URL affichera la salle 3D.
 */
export default function Musee() {
  const { slug = '' } = useParams();
  const { museesDebloques } = useCasino();
  const musee = museeParSlug(slug);

  // Un lien partagé ou tapé à la main ne doit pas ouvrir un musée qu'on n'a pas payé
  if (!musee || !museesDebloques.includes(musee.slug)) return <Navigate to="/" replace />;

  const Jeu = COMPOSANTS_JEUX[musee.slug];

  return (
    <div className="min-h-screen bg-[#161a4d] px-4 py-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RetourPlanete />
          <BarreCasino />
        </div>

        <header className="jouet-apparition text-center">
          <h1 className="jouet-titre m-0 text-4xl md:text-6xl">{musee.jeu}</h1>
          <p className="jouet-pastille mt-3 inline-block bg-[var(--creme)] text-lg">
            <span aria-hidden="true">🎲 </span>Le jeu du musée : {musee.nom}
          </p>
        </header>

        <section aria-label="Présentation du jeu" className="jouet-panneau px-5 py-4">
          <p className="m-0 text-lg leading-snug">{musee.exposition}</p>
        </section>

        {Jeu ? <Jeu /> : <p className="jouet-panneau m-0 px-5 py-4 text-center font-semibold">Jeu bientôt disponible</p>}
      </div>
    </div>
  );
}
