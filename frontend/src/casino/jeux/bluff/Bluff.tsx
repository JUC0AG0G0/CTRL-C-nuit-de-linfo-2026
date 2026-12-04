import { useId } from 'react';
import Carte from '../../../components/casino/Carte';
import PanneauCoach from '../../../components/casino/PanneauCoach';
import BoutonRegles from '../../commun/BoutonRegles';
import { useFocusSurPhase } from '../../commun/useFocusSurPhase';
import { BLUFF_UNITE } from '../../economie.config';
import type { Carte as CarteJeu } from '../../types';
import type { StyleIa } from './bluff.adaptation';
import type { ActionBluff, ActionJouee, EtatBluff } from './bluff.regles';
import { SOLDE_MIN_BLUFF, useBluff } from './useBluff';

const LIBELLES: Readonly<Record<ActionBluff, string>> = {
  passer: 'Passer',
  miser: 'Miser',
  suivre: 'Suivre',
  'se-coucher': 'Se coucher',
};

const STYLES: Readonly<Record<StyleIa, string>> = {
  equilibre: 'équilibre',
  'bluff-plus': 'bluffe plus',
  'bluff-jamais': 'ne bluffe plus',
};

/** Chaque action racontée, côté joueur puis côté IA. */
const RECITS: Readonly<Record<ActionBluff, { joueur: string; ia: string }>> = {
  passer: { joueur: 'Tu passes.', ia: "L'IA passe." },
  miser: { joueur: 'Tu mises.', ia: "L'IA mise." },
  suivre: { joueur: 'Tu suis.', ia: "L'IA suit." },
  'se-coucher': { joueur: 'Tu te couches.', ia: "L'IA se couche." },
};

/** « Tu passes. L'IA mise. » : la séquence se comprend sans regarder les boutons. */
export function recit(actions: readonly ActionJouee[]): string {
  return actions.map(({ acteur, action }) => RECITS[action][acteur]).join(' ');
}

function messageResultat({ statut, gagnant, abattage, pot }: EtatBluff): string {
  if (statut !== 'terminee') return '';
  const tokens = pot * BLUFF_UNITE;
  if (gagnant === 'joueur') {
    const raison = abattage ? 'Ta carte est la plus forte' : "L'IA se couche";
    return `${raison} : tu remportes le pot de ${tokens} tokens.`;
  }
  const raison = abattage ? "La carte de l'IA est plus forte" : 'Tu te couches';
  return `${raison} : l'IA remporte le pot de ${tokens} tokens.`;
}

function Main({ titre, carte, cachee = false }: Readonly<{ titre: string; carte: CarteJeu; cachee?: boolean }>) {
  const idTitre = useId();
  return (
    <div role="group" aria-labelledby={idTitre} className="flex flex-col items-center gap-2">
      <h2 id={idTitre} className="m-0 text-lg font-bold">
        {titre}
      </h2>
      <Carte carte={carte} cachee={cachee} />
    </div>
  );
}

/** Vue 2D du Bluff (poker de Kuhn) : affiche l'état de `useBluff` et appelle ses actions, rien de plus. */
export default function Bluff() {
  const { etat, actions, style, coach, peutCommencer, nouvelleManche, agir } = useBluff();
  const idRaisonManche = useId();

  // Le focus suit chaque réplique : on joue toute la manche au clavier
  const zoneActions = useFocusSurPhase(etat ? `${etat.statut}-${etat.actions.length}` : 'attente');
  const enCours = etat?.statut === 'en-cours';
  const soldeInsuffisant = !enCours && !peutCommencer;

  return (
    <>
      <section aria-label="Table du Bluff" className="jouet-panneau flex flex-col gap-4 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="jouet-pastille m-0">Style de l'IA : {STYLES[style]}</p>
          <BoutonRegles slug="bluff" />
        </div>
        {etat === null ? (
          <p className="m-0 text-lg">
            Une carte chacun : valet, dame ou roi. L'entrée coûte {BLUFF_UNITE} tokens, chaque mise aussi. Bluffe, ou
            démasque les bluffs de l'IA !
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap justify-center gap-8">
              <Main titre="Ta carte" carte={etat.carteJoueur} />
              <Main titre="Carte de l'IA" carte={etat.carteIa} cachee={enCours} />
            </div>
            <p className="m-0 font-semibold">Pot : {etat.pot * BLUFF_UNITE} tokens</p>
            <p className="m-0">{recit(etat.actions)}</p>
          </div>
        )}

        <p aria-live="polite" className="m-0 min-h-6 text-lg font-bold">
          {etat ? messageResultat(etat) : ''}
        </p>

        <div ref={zoneActions} className="flex flex-wrap items-center gap-3">
          {actions.map((action) => (
            <button key={action} type="button" className="jouet-bouton px-5 py-2" onClick={() => agir(action)}>
              {LIBELLES[action]}
            </button>
          ))}
          {!enCours && (
            <button
              type="button"
              className="jouet-bouton px-5 py-2"
              disabled={!peutCommencer}
              aria-describedby={soldeInsuffisant ? idRaisonManche : undefined}
              onClick={nouvelleManche}
            >
              Nouvelle manche
            </button>
          )}
          {soldeInsuffisant && (
            <span id={idRaisonManche} className="text-sm font-semibold">
              Il faut {SOLDE_MIN_BLUFF} tokens pour jouer une manche
            </span>
          )}
        </div>
      </section>
      <PanneauCoach message={coach} />
    </>
  );
}
