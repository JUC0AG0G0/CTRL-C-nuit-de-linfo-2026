import { useId } from 'react';
import { pourcentage } from '../../coach/messages';
import type { ResultatSimulation } from './bonneteau.simulation';

const LARGEUR = 60;
const HAUTEUR = 120;

interface PropsBarre {
  nom: string;
  victoires: number;
  parties: number;
  couleur: string;
}

/** Une stratégie : la barre est décorative, son nom et ses chiffres sont écrits en clair. */
function Barre({ nom, victoires, parties, couleur }: Readonly<PropsBarre>) {
  const part = victoires / Math.max(parties, 1);
  const hauteur = part * HAUTEUR;
  return (
    <div className="flex flex-col items-center gap-1">
      <svg aria-hidden="true" viewBox={`-2 -2 ${LARGEUR + 4} ${HAUTEUR + 4}`} className="h-32 w-16">
        <rect
          x="0"
          y={HAUTEUR - hauteur}
          width={LARGEUR}
          height={hauteur}
          rx="8"
          fill={couleur}
          stroke="var(--encre)"
          strokeWidth="3"
        />
      </svg>
      <p className="m-0 text-center">
        <span className="block text-lg font-bold">{nom}</span>
        Victoires : {victoires} ({pourcentage(part)})
      </p>
    </div>
  );
}

/** Histogramme d'une simulation : victoires en gardant le premier choix contre victoires en changeant. */
export default function HistogrammeBonneteau({ resultat }: Readonly<{ resultat: ResultatSimulation }>) {
  const titreId = useId();
  const { parties, victoiresGarder, victoiresChanger } = resultat;
  return (
    <figure aria-labelledby={titreId} className="m-0 flex flex-col items-center gap-2">
      <figcaption id={titreId} className="font-bold">
        {parties.toLocaleString('fr-FR')} parties simulées
      </figcaption>
      <div className="flex items-end gap-8">
        <Barre nom="Garder" victoires={victoiresGarder} parties={parties} couleur="white" />
        <Barre nom="Changer" victoires={victoiresChanger} parties={parties} couleur="var(--soleil)" />
      </div>
    </figure>
  );
}
