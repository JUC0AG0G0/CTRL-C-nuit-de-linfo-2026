import { useId, useState } from "react";
import PanneauCoach from "../../../components/casino/PanneauCoach";
import SelecteurMise from "../../../components/casino/SelecteurMise";
import BoutonRegles from "../../commun/BoutonRegles";
import {
  carteDepuisCode,
  nomCarte,
  SYMBOLES,
  valeurCourte,
} from "../../commun/cartes";
import { useFocusSurPhase } from "../../commun/useFocusSurPhase";
import {
  FUSEE_CIBLE_BOT,
  FUSEE_VOLS_BILAN,
  MISE_MIN,
} from "../../economie.config";
import { useCasino } from "../../sauvegarde/CasinoContext";
import type { CodeCarte } from "../../types";
import BilanFusee from "./BilanFusee";
import { courbesBilan, estVolDeBilan } from "./fusee.bilan";
import { coachEsperance, coachRefaire } from "./fusee.coach";
import type { EtatFusee } from "./fusee.regles";
import { type PointVol, useFusee } from "./useFusee";

const LARGEUR = 300;
const HAUTEUR = 160;
// Échelle minimale du graphique : elle s'agrandit quand le vol dépasse 10 s ou ×2
const SECONDES_VISIBLES = 10;
const MULTIPLICATEUR_VISIBLE = 2;

const format = (m: number) => `×${m.toFixed(2)}`;

/** Points SVG de la courbe : le temps en abscisse, le multiplicateur (à partir de ×1) en ordonnée. */
function tracer(points: readonly PointVol[]): {
  trace: string;
  x: number;
  y: number;
  yBot: number;
} {
  const [dernier] = points.slice(-1);
  const echelleX = LARGEUR / Math.max(SECONDES_VISIBLES, dernier.secondes);
  const echelleY =
    HAUTEUR / (Math.max(MULTIPLICATEUR_VISIBLE, dernier.multiplicateur) - 1);
  const position = (p: PointVol) => [
    p.secondes * echelleX,
    HAUTEUR - (p.multiplicateur - 1) * echelleY,
  ];
  const trace = points.map((p) => position(p).join(",")).join(" ");
  const [x, y] = position(dernier);
  return { trace, x, y, yBot: HAUTEUR - (FUSEE_CIBLE_BOT - 1) * echelleY };
}

/** Pendant le vol, le dernier point de la courbe ; ensuite, là où le vol s'est arrêté. */
function multiplicateurAffiche(
  etat: EtatFusee,
  points: readonly PointVol[],
): number {
  if (etat.statut === "explose") return etat.explosion;
  const [dernier] = points.slice(-1);
  return etat.multiplicateurEncaisse ?? dernier.multiplicateur;
}

function messageResultat(etat: EtatFusee, points: readonly PointVol[]): string {
  const { statut, explosion, gain, mise } = etat;
  if (statut === "encaisse") {
    return `Encaissé à ${format(multiplicateurAffiche(etat, points))} : tu remportes ${gain} tokens. La fusée aurait explosé à ${format(explosion)}.`;
  }
  if (statut === "explose")
    return `Boum ! La fusée a explosé à ${format(explosion)} : ta mise de ${mise} tokens est perdue.`;
  return "";
}

/** La fusée en vol : l'emoji par défaut, ou la carte de la collection choisie (purement décoratif). */
function Engin({
  x,
  y,
  visuel,
}: Readonly<{ x: number; y: number; visuel: CodeCarte | null }>) {
  if (!visuel) {
    return (
      <text
        x={x}
        y={y}
        fontSize="24"
        textAnchor="middle"
        dominantBaseline="middle"
        aria-hidden="true"
      >
        🚀
      </text>
    );
  }
  const { valeur, couleur } = carteDepuisCode(visuel);
  return (
    <g aria-hidden="true">
      <rect
        x={x - 14}
        y={y - 18}
        width="28"
        height="36"
        rx="5"
        fill="white"
        stroke="var(--soleil)"
        strokeWidth="3"
      />
      <text
        x={x}
        y={y}
        fontSize="13"
        fontWeight="bold"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="var(--encre)"
      >
        {valeurCourte(valeur)}
        {SYMBOLES[couleur]}
      </text>
    </g>
  );
}

function Courbe({
  points,
  visuel,
}: Readonly<{ points: readonly PointVol[]; visuel: CodeCarte | null }>) {
  const { trace, x, y, yBot } = tracer(points);
  return (
    <svg
      role="img"
      aria-label="Courbe du vol de la fusée"
      viewBox={`-10 -20 ${LARGEUR + 30} ${HAUTEUR + 30}`}
      className="w-full max-w-xl rounded-3xl bg-[#161a4d]"
    >
      {/* Repère du bot de référence, qui encaisse toujours au même multiplicateur */}
      <line
        x1="0"
        x2={LARGEUR}
        y1={yBot}
        y2={yBot}
        stroke="white"
        strokeWidth="2"
        strokeDasharray="8 6"
      />
      <text
        x={LARGEUR}
        y={yBot - 6}
        fontSize="14"
        textAnchor="end"
        fill="white"
      >
        bot de référence ×{FUSEE_CIBLE_BOT}
      </text>
      <polyline
        points={trace}
        fill="none"
        stroke="var(--soleil)"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <Engin x={x} y={y} visuel={visuel} />
    </svg>
  );
}

/** Vue 2D de la Fusée : affiche l'état de `useFusee` et appelle ses actions, rien de plus. */
export default function Fusee({
  maintenant = () => performance.now(),
}: Readonly<{ maintenant?: () => number }>) {
  const { solde, historique, collection } = useCasino();
  const { etat, points, volsTermines, decoller, encaisser, nouveauVol } =
    useFusee(maintenant);
  const [mise, setMise] = useState(MISE_MIN);
  const [choixVisuel, setChoixVisuel] = useState<CodeCarte | null>(null);
  const idVisuel = useId();
  // Une carte qui a quitté la collection (« Recommencer ») ne peut plus servir de visuel
  const visuel =
    choixVisuel && collection.includes(choixVisuel) ? choixVisuel : null;
  const phase = etat === null ? "mise" : etat.statut;
  const zoneActions = useFocusSurPhase(phase);

  // Le coach et le bilan se lisent dans l'historique, une fois le vol terminé
  const vols = historique.fusee ?? [];
  const termine = phase === "encaisse" || phase === "explose";
  const coach = termine
    ? (coachRefaire(vols) ?? coachEsperance(volsTermines, vols))
    : null;
  const bilan = termine && estVolDeBilan(volsTermines);

  return (
    <>
      <section
        aria-label="Pas de tir de la fusée"
        className="jouet-panneau flex flex-col gap-4 px-5 py-4"
      >
        <div className="flex justify-end">
          <BoutonRegles slug="fusee" />
        </div>
        {etat === null ? (
          <>
            <p className="m-0 text-lg">
              Choisis ta mise et fais décoller la fusée. Plus elle monte, plus
              ta mise grandit : encaisse avant qu'elle explose !
            </p>
            <SelecteurMise valeur={mise} onChange={setMise} solde={solde} />
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor={idVisuel} className="font-semibold">
                Visuel de la fusée
              </label>
              <select
                id={idVisuel}
                className="rounded-xl border-[3px] border-[var(--encre)] bg-white px-3 py-1"
                value={visuel ?? ""}
                onChange={(e) =>
                  setChoixVisuel((e.target.value || null) as CodeCarte | null)
                }
              >
                <option value="">Fusée par défaut</option>
                {collection.map((code) => (
                  <option key={code} value={code}>
                    {nomCarte(carteDepuisCode(code))}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3">
            {/* Le multiplicateur change à chaque image : on ne l'annonce pas, seul le résultat l'est */}
            <p aria-live="off" className="m-0 text-5xl font-bold">
              {format(multiplicateurAffiche(etat, points))}
            </p>
            <Courbe points={points} visuel={visuel} />
            <p className="m-0">Mise engagée : {etat.mise} tokens</p>
          </div>
        )}

        <p aria-live="polite" className="m-0 min-h-6 text-lg font-bold">
          {etat ? messageResultat(etat, points) : ""}
        </p>
        {bilan && (
          <BilanFusee points={courbesBilan(vols.slice(-FUSEE_VOLS_BILAN))} />
        )}

        <div ref={zoneActions} className="flex flex-wrap items-center gap-3">
          {phase === "mise" && (
            <button
              type="button"
              className="jouet-bouton px-5 py-2"
              disabled={mise > solde}
              onClick={() => decoller(mise)}
            >
              Décoller
            </button>
          )}
          {phase === "en-vol" && (
            <button
              type="button"
              className="jouet-bouton px-5 py-2"
              onClick={encaisser}
            >
              Encaisser
            </button>
          )}
          {termine && (
            <button
              type="button"
              className="jouet-bouton px-5 py-2"
              onClick={nouveauVol}
            >
              Nouveau vol
            </button>
          )}
        </div>
      </section>
      <PanneauCoach message={coach} />
    </>
  );
}
