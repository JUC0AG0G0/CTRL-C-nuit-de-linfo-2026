import type { CSSProperties } from 'react';
import cadreCommune from '../../assets/cartes/cadre-commune.jpeg';
import cadreLegendaire from '../../assets/cartes/cadre-legendaire.jpeg';
import cadreRare from '../../assets/cartes/cadre-rare.jpeg';
import { CONTENU_CARTES } from '../../casino/cartes-contenu';
import { nomCarte, rarete, SYMBOLES, valeurCourte } from '../../casino/commun/cartes';
import type { Carte, Rarete } from '../../casino/types';

interface Props {
  carte?: Carte;
  cachee?: boolean;
  /** Largeur de la carte (classe Tailwind) : tout le reste suit, textes compris. */
  className?: string;
}

const CADRES: Record<Rarete, string> = { commune: cadreCommune, rare: cadreRare, legendaire: cadreLegendaire };

/** Rectangle en pixels, mesuré sur les images de cadre (895 × 1200). */
interface Zone {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

// Bord extérieur de la carte : le fond gris qui l'entoure sur l'image est rogné
const CARTE: Zone = { x: 55, y: 40, largeur: 788, hauteur: 1123 };
const ZONES = {
  cadre: { x: 0, y: 0, largeur: 895, hauteur: 1200 },
  titre: { x: 150, y: 120, largeur: 498, hauteur: 86 },
  numero: { x: 660, y: 104, largeur: 108, hauteur: 116 },
  illustration: { x: 141, y: 269, largeur: 620, hauteur: 558 },
  description: { x: 145, y: 900, largeur: 615, hauteur: 198 },
} satisfies Record<string, Zone>;

const pourcent = (fraction: number) => `${fraction * 100}%`;

/** Place une zone du cadre en pourcentages de la carte : la carte garde ses proportions à toute taille. */
function placer(zone: Zone): CSSProperties {
  return {
    left: pourcent((zone.x - CARTE.x) / CARTE.largeur),
    top: pourcent((zone.y - CARTE.y) / CARTE.hauteur),
    width: pourcent(zone.largeur / CARTE.largeur),
    height: pourcent(zone.hauteur / CARTE.hauteur),
  };
}

const FORME: CSSProperties = { aspectRatio: `${CARTE.largeur} / ${CARTE.hauteur}`, borderRadius: '5% / 3.5%' };
const BASE = 'relative block shrink-0 overflow-hidden';

function Dos({ className }: Readonly<{ className: string }>) {
  return (
    <span role="img" aria-label="carte cachée" style={FORME} className={`${BASE} ${className} bg-[var(--encre)]`}>
      <span
        aria-hidden="true"
        className="absolute inset-[6%] rounded-[8%/5.5%] border-4 border-dashed border-[var(--soleil)]"
      />
    </span>
  );
}

/**
 * Carte de la collection : titre en haut, valeur et couleur dans l'encadré de droite, illustration au centre,
 * description en bas, dans un cadre qui dépend de la rareté. Les tailles de texte sont en `cqw` (largeur de la carte).
 */
export default function CarteIllustree({ carte, cachee = false, className = 'w-64' }: Readonly<Props>) {
  if (!carte || cachee) return <Dos className={className} />;

  const nom = nomCarte(carte);
  const contenu = CONTENU_CARTES[carte.code];
  const symbole = SYMBOLES[carte.couleur];
  // Rouge 700 sur le fond clair de l'encadré : contraste supérieur au minimum de 4,5:1
  const couleur = carte.couleur === 'coeur' || carte.couleur === 'carreau' ? 'text-red-700' : 'text-[var(--encre)]';

  return (
    <figure aria-label={nom} style={FORME} className={`${BASE} ${className} @container m-0 text-[var(--encre)]`}>
      <img src={CADRES[rarete(carte.valeur)]} alt="" className="absolute max-w-none" style={placer(ZONES.cadre)} />

      <span className="absolute flex items-center" style={placer(ZONES.titre)}>
        <span className="line-clamp-2 text-[3.6cqw] leading-tight font-bold first-letter:uppercase">
          {contenu?.titre ?? nom}
        </span>
      </span>

      <span
        aria-hidden="true"
        className={`absolute flex flex-col items-center justify-center leading-none font-bold ${couleur}`}
        style={placer(ZONES.numero)}
      >
        <span className="text-[5.5cqw]">{valeurCourte(carte.valeur)}</span>
        <span className="text-[6cqw]">{symbole}</span>
      </span>

      {contenu?.image ? (
        <img
          src={contenu.image}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute object-cover"
          style={placer(ZONES.illustration)}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`absolute flex items-center justify-center bg-[var(--creme)] text-[30cqw] ${couleur}`}
          style={placer(ZONES.illustration)}
        >
          {symbole}
        </span>
      )}

      {contenu?.description && (
        <span className="absolute overflow-hidden text-[4.4cqw] leading-snug font-medium" style={placer(ZONES.description)}>
          {contenu.description}
        </span>
      )}
    </figure>
  );
}
