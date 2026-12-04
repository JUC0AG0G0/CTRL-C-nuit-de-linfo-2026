import { useId } from "react";
import { avecSigne } from "../../coach/messages";
import { FUSEE_CIBLE_BOT } from "../../economie.config";
import type { PointBilan } from "./fusee.bilan";

const LARGEUR = 300;
const HAUTEUR = 140;
const DEPART: PointBilan = { vol: 0, joueur: 0, bot: 0 };

/** Polylignes SVG des soldes cumulés, depuis 0 avant le premier vol. */
function tracer(
  points: readonly PointBilan[],
): Record<"joueur" | "bot", string> {
  const tous = [DEPART, ...points];
  const valeurs = tous.flatMap((p) => [p.joueur, p.bot]);
  const min = Math.min(...valeurs);
  const echelleX = LARGEUR / Math.max(points.length, 1);
  const echelleY = HAUTEUR / Math.max(Math.max(...valeurs) - min, 1);
  const trace = (qui: "joueur" | "bot") =>
    tous
      .map((p) => `${p.vol * echelleX},${HAUTEUR - (p[qui] - min) * echelleY}`)
      .join(" ");
  return { joueur: trace("joueur"), bot: trace("bot") };
}

/** Bilan des derniers vols : tes gains cumulés face à ceux du bot ; le tableau masqué donne les valeurs aux lecteurs d'écran. */
export default function BilanFusee({
  points,
}: Readonly<{ points: readonly PointBilan[] }>) {
  const titreId = useId();
  const traces = tracer(points);
  const [dernier] = [DEPART, ...points].slice(-1);
  return (
    <figure
      aria-labelledby={titreId}
      className="m-0 flex flex-col items-center gap-2"
    >
      <figcaption id={titreId} className="text-lg font-bold">
        Bilan de tes {points.length} derniers vols
      </figcaption>
      {/* Décoratif : la légende et le tableau disent la même chose en texte */}
      <svg
        aria-hidden="true"
        viewBox={`-10 -10 ${LARGEUR + 20} ${HAUTEUR + 20}`}
        className="w-full max-w-xl rounded-3xl bg-[#161a4d]"
      >
        <polyline
          points={traces.bot}
          fill="none"
          stroke="white"
          strokeWidth="3"
          strokeDasharray="8 6"
        />
        <polyline
          points={traces.joueur}
          fill="none"
          stroke="var(--soleil)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <p className="m-0">
        Toi (trait jaune) : {avecSigne(dernier.joueur)} tokens. Le bot de
        référence à ×{FUSEE_CIBLE_BOT} (pointillés blancs) :{" "}
        {avecSigne(dernier.bot)} tokens.
      </p>
      <table className="sr-only">
        <caption>Gains cumulés après chaque vol</caption>
        <thead>
          <tr>
            <th scope="col">Vol</th>
            <th scope="col">Toi</th>
            <th scope="col">Bot</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.vol}>
              <th scope="row">{p.vol}</th>
              <td>{avecSigne(p.joueur)}</td>
              <td>{avecSigne(p.bot)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
