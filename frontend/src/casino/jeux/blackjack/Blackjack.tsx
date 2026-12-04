import { useEffect, useId, useRef, useState } from 'react';
import Carte from '../../../components/casino/Carte';
import PanneauCoach from '../../../components/casino/PanneauCoach';
import { pourcentage } from '../../coach/messages';
import SelecteurMise from '../../../components/casino/SelecteurMise';
import BoutonRegles from '../../commun/BoutonRegles';
import { MISE_MIN } from '../../economie.config';
import { useCasino } from '../../sauvegarde/CasinoContext';
import type { Carte as CarteJeu } from '../../types';
import { type EtatBlackjack, valeurMain } from './blackjack.regles';
import { useBlackjack } from './useBlackjack';

type Phase = 'mise' | EtatBlackjack['statut'];

function messageResultat({ resultat, gain, mise }: EtatBlackjack): string {
  switch (resultat) {
    case 'blackjack':
      return `Blackjack ! Tu remportes ${gain} tokens.`;
    case 'victoire':
      return `Gagné ! Tu remportes ${gain} tokens.`;
    case 'egalite':
      return `Égalité : ta mise de ${mise} tokens t'est rendue.`;
    case 'defaite':
      return `Perdu : ta mise de ${mise} tokens reste au croupier.`;
    default:
      return '';
  }
}

interface PropsMain {
  titre: string;
  cartes: readonly CarteJeu[];
  /** Nombre de cartes visibles ; les suivantes sont affichées face cachée. */
  visibles?: number;
}

function Main({ titre, cartes, visibles = cartes.length }: Readonly<PropsMain>) {
  const idTitre = useId();
  const total = visibles === cartes.length ? valeurMain(cartes).total : null;
  return (
    <div role="group" aria-labelledby={idTitre} className="flex flex-col gap-2">
      <h2 id={idTitre} className="m-0 text-lg font-bold">
        {titre}
      </h2>
      <div className="flex flex-wrap gap-2">
        {cartes.map((carte, i) => (
          <Carte key={carte.code} carte={carte} cachee={i >= visibles} />
        ))}
      </div>
      {total !== null && <p className="m-0 font-semibold">Total : {total}</p>}
    </div>
  );
}

/** Vue 2D du blackjack : affiche l'état de `useBlackjack` et appelle ses actions, rien de plus. */
export default function Blackjack() {
  const { solde } = useCasino();
  const { etat, peutDoubler, risque, coach, distribuer, tirer, rester, doubler, nouvelleMain } = useBlackjack();
  const [mise, setMise] = useState(MISE_MIN);
  const idRaisonDoubler = useId();

  // À chaque changement de phase, le focus passe au premier bouton actif : on joue tout au clavier
  const phase: Phase = etat === null ? 'mise' : etat.statut;
  const zoneActions = useRef<HTMLDivElement>(null);
  const phasePrecedente = useRef(phase);
  useEffect(() => {
    if (phasePrecedente.current === phase) return;
    phasePrecedente.current = phase;
    zoneActions.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }, [phase]);

  const doublerRefuseFauteDeSolde = etat?.statut === 'tour-joueur' && etat.joueur.length === 2 && !peutDoubler;

  return (
    <>
      <section aria-label="Table de blackjack" className="jouet-panneau flex flex-col gap-4 px-5 py-4">
        <div className="flex justify-end">
          <BoutonRegles slug="blackjack" />
        </div>
        {etat === null ? (
          <>
            <p className="m-0 text-lg">Choisis ta mise, puis distribue les cartes. Approche-toi de 21 sans le dépasser !</p>
            <SelecteurMise valeur={mise} onChange={setMise} solde={solde} />
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <Main titre="Main du croupier" cartes={etat.croupier} visibles={phase === 'tour-joueur' ? 1 : undefined} />
            <Main titre="Ta main" cartes={etat.joueur} />
            <p className="m-0">Mise engagée : {etat.mise} tokens</p>
            {risque !== null && (
              <p className="m-0 font-semibold">Risque de dépasser 21 si tu tires : {pourcentage(risque)}</p>
            )}
          </div>
        )}

        <p aria-live="polite" className="m-0 min-h-6 text-lg font-bold">
          {etat ? messageResultat(etat) : ''}
        </p>

        <div ref={zoneActions} className="flex flex-wrap items-center gap-3">
          {phase === 'mise' && (
            <button type="button" className="jouet-bouton px-5 py-2" disabled={mise > solde} onClick={() => distribuer(mise)}>
              Distribuer
            </button>
          )}
          {phase === 'tour-joueur' && (
            <>
              <button type="button" className="jouet-bouton px-5 py-2" onClick={tirer}>
                Tirer
              </button>
              <button type="button" className="jouet-bouton px-5 py-2" onClick={rester}>
                Rester
              </button>
              <button
                type="button"
                className="jouet-bouton px-5 py-2"
                disabled={!peutDoubler}
                aria-describedby={doublerRefuseFauteDeSolde ? idRaisonDoubler : undefined}
                onClick={doubler}
              >
                Doubler
              </button>
              {doublerRefuseFauteDeSolde && (
                <span id={idRaisonDoubler} className="text-sm font-semibold">
                  Pas assez de tokens pour doubler
                </span>
              )}
            </>
          )}
          {phase === 'terminee' && (
            <button type="button" className="jouet-bouton px-5 py-2" onClick={nouvelleMain}>
              Nouvelle main
            </button>
          )}
        </div>
      </section>
      <PanneauCoach message={coach} />
    </>
  );
}
