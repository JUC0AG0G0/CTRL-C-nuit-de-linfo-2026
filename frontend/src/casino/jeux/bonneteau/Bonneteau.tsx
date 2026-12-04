import { useId, useState } from 'react';
import Carte from '../../../components/casino/Carte';
import PanneauCoach from '../../../components/casino/PanneauCoach';
import SelecteurMise from '../../../components/casino/SelecteurMise';
import BoutonRegles from '../../commun/BoutonRegles';
import { hasardCrypto } from '../../commun/hasard';
import { useFocusSurPhase } from '../../commun/useFocusSurPhase';
import { BONNETEAU_SIMULATIONS, MISE_MIN } from '../../economie.config';
import { useCasino } from '../../sauvegarde/CasinoContext';
import { coachApresManche } from './bonneteau.coach';
import { type EtatBonneteau, type Gobelet, gobeletRestant } from './bonneteau.regles';
import { type ResultatSimulation, simuler } from './bonneteau.simulation';
import HistogrammeBonneteau from './HistogrammeBonneteau';
import { type PartieBonneteau, useBonneteau } from './useBonneteau';

type Phase = 'mise' | 'montre' | 'noir' | EtatBonneteau['statut'];

const GOBELETS: readonly Gobelet[] = [0, 1, 2];

function phaseDe(partie: PartieBonneteau | null): Phase {
  if (partie === null) return 'mise';
  if (partie.lumiere === 'allumee') return 'montre';
  if (partie.lumiere === 'noir') return 'noir';
  return partie.regles.statut;
}

/** Les gobelets sont numérotés de 1 à 3 à l'écran. */
const numero = (gobelet: Gobelet) => gobelet + 1;

function message(phase: Phase, { choix, souleve, position, gagne, gain, mise }: EtatBonneteau): string {
  if (phase === 'montre') return 'Retiens bien la carte : elle va se cacher sous un des 3 gobelets.';
  if (phase === 'noir') return 'Lumière éteinte…';
  if (phase === 'choix') return 'Sous quel gobelet est la carte ?';
  if (phase === 'decision' && choix !== null && souleve !== null) {
    const autre = gobeletRestant(choix, souleve);
    return `Le gobelet ${numero(souleve)} est vide. Garde le gobelet ${numero(choix)} ou change pour le gobelet ${numero(autre)}.`;
  }
  if (gagne) return `Gagné ! La carte était sous le gobelet ${numero(position)} : tu remportes ${gain} tokens.`;
  return `Perdu : la carte était sous le gobelet ${numero(position)}. Ta mise de ${mise} tokens est perdue.`;
}

interface PropsGobelet {
  gobelet: Gobelet;
  phase: Phase;
  etat: EtatBonneteau;
  onChoisir: (gobelet: Gobelet) => void;
}

/** Un gobelet : même nom pour les trois tant que la carte est cachée, son contenu n'apparaît qu'une fois soulevé. */
function GobeletJeu({ gobelet, phase, etat, onChoisir }: Readonly<PropsGobelet>) {
  const revele = phase === 'terminee' || (phase === 'decision' && etat.souleve === gobelet);
  const melange = phase === 'noir' ? 'animate-bounce motion-reduce:animate-none' : '';
  let contenu = null;
  if (revele) {
    contenu = etat.position === gobelet ? <Carte carte={etat.carte} /> : <span className="font-semibold">Vide</span>;
  }
  return (
    <div className="flex min-h-36 w-24 flex-col items-center gap-2">
      <button
        type="button"
        className={`jouet-bouton px-4 py-3 ${melange}`}
        disabled={phase !== 'choix'}
        aria-pressed={etat.choix === gobelet}
        onClick={() => onChoisir(gobelet)}
      >
        Gobelet {numero(gobelet)}
      </button>
      {contenu}
    </div>
  );
}

/** Vue 2D du Bonneteau : affiche l'état de `useBonneteau` et appelle ses actions, rien de plus. */
export default function Bonneteau() {
  const { solde, historique } = useCasino();
  const { partie, manchesTerminees, peutDoubler, jouer, eteindreLumiere, choisir, doubler, decider, nouvellePartie } =
    useBonneteau();
  const [mise, setMise] = useState(MISE_MIN);
  const [simulation, setSimulation] = useState<ResultatSimulation | null>(null);
  const idRaisonDoubler = useId();

  // À chaque changement de phase, le focus passe au premier bouton actif : on joue tout au clavier
  const phase = phaseDe(partie);
  const zoneActions = useFocusSurPhase(phase);
  const etat = partie?.regles;
  const doublerRefuseFauteDeSolde = phase === 'decision' && etat?.aDouble === false && !peutDoubler;
  const sombre = phase === 'noir' ? 'bg-[var(--encre)] text-white' : '';
  // Le coach se lit dans l'historique, une fois la manche terminée
  const coach = phase === 'terminee' ? coachApresManche(historique.bonneteau ?? [], manchesTerminees) : null;

  return (
    <>
      <section aria-label="Table du Bonneteau" className="jouet-panneau flex flex-col gap-4 px-5 py-4">
        <div className="flex justify-end">
          <BoutonRegles slug="bonneteau" />
        </div>
        {etat === undefined ? (
          <>
            <p className="m-0 text-lg">Choisis ta mise, regarde la carte, puis retrouve-la sous les gobelets !</p>
            <SelecteurMise valeur={mise} onChange={setMise} solde={solde} />
          </>
        ) : (
          <p className="m-0">Mise engagée : {etat.mise} tokens</p>
        )}

        {phase === 'montre' && etat && <Carte carte={etat.carte} />}

        <p aria-live="polite" className={`m-0 min-h-6 rounded-xl px-2 py-1 text-lg font-bold ${sombre}`}>
          {etat ? message(phase, etat) : ''}
        </p>

        <div ref={zoneActions} className="flex flex-col gap-4">
          {etat && phase !== 'montre' && (
            <div className={`flex flex-wrap justify-center gap-3 rounded-2xl p-3 ${sombre}`}>
              {GOBELETS.map((gobelet) => (
                <GobeletJeu key={gobelet} gobelet={gobelet} phase={phase} etat={etat} onChoisir={choisir} />
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {phase === 'mise' && (
              <button
                type="button"
                className="jouet-bouton px-5 py-2"
                disabled={mise > solde}
                onClick={() => jouer(mise)}
              >
                Jouer
              </button>
            )}
            {phase === 'montre' && (
              <button type="button" className="jouet-bouton px-5 py-2" onClick={eteindreLumiere}>
                Éteindre la lumière
              </button>
            )}
            {phase === 'decision' && (
              <>
                <button type="button" className="jouet-bouton px-5 py-2" onClick={() => decider('garder')}>
                  Garder
                </button>
                <button type="button" className="jouet-bouton px-5 py-2" onClick={() => decider('changer')}>
                  Changer
                </button>
                <button
                  type="button"
                  className="jouet-bouton px-5 py-2"
                  disabled={!peutDoubler}
                  aria-describedby={doublerRefuseFauteDeSolde ? idRaisonDoubler : undefined}
                  onClick={doubler}
                >
                  Doubler la mise
                </button>
                {doublerRefuseFauteDeSolde && (
                  <span id={idRaisonDoubler} className="text-sm font-semibold">
                    Pas assez de tokens pour doubler
                  </span>
                )}
              </>
            )}
            {phase === 'terminee' && (
              <button type="button" className="jouet-bouton px-5 py-2" onClick={nouvellePartie}>
                Nouvelle partie
              </button>
            )}
          </div>
        </div>
      </section>
      {/* Hors de la zone d'actions : simuler ne vole pas le focus des gobelets, et ne coûte rien */}
      <section aria-label="Simulation" className="jouet-panneau flex flex-col items-center gap-3 px-5 py-4">
        <p className="m-0">Garder ou changer ? Fais jouer l'ordinateur des centaines de fois, sans miser.</p>
        <button
          type="button"
          className="jouet-bouton px-5 py-2"
          onClick={() => setSimulation(simuler(BONNETEAU_SIMULATIONS, hasardCrypto))}
        >
          Simuler {BONNETEAU_SIMULATIONS.toLocaleString('fr-FR')} parties
        </button>
        {simulation && <HistogrammeBonneteau resultat={simulation} />}
      </section>
      <PanneauCoach message={coach} />
    </>
  );
}
