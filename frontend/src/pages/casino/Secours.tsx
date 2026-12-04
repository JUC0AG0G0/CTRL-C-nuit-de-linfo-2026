import { Link } from 'react-router-dom';
import BarreCasino from '../../components/casino/BarreCasino';
import Carte from '../../components/casino/Carte';
import { pourcentage } from '../../casino/coach/messages';
import { useFocusSurPhase } from '../../casino/commun/useFocusSurPhase';
import { GAIN_SECOURS, PLAFOND_SECOURS, SEUIL_SECOURS } from '../../casino/economie.config';
import { type FinSecours, useSecours } from '../../casino/jeux/secours/useSecours';

const FINS: Readonly<Record<FinSecours, string>> = {
  erreur: 'Raté ! La série s’arrête là.',
  'plus-de-cartes': 'Plus de cartes : la série s’arrête là.',
  plafond: `Plafond atteint : ${PLAFOND_SECOURS} tokens.`,
};

const ACCES_RESERVE = `Le secours est réservé aux joueurs qui ont moins de ${SEUIL_SECOURS} tokens.`;

/**
 * Les deux pourcentages affichés. « Plus bas » est le complément de « plus haut » arrondi :
 * arrondis séparément, 12,5 % et 87,5 % donneraient 13 % et 88 %, soit 101 %.
 */
function pourcentagesAffiches({ plusHaut, plusBas }: { plusHaut: number; plusBas: number }) {
  if (plusHaut + plusBas === 0) return { haut: pourcentage(0), bas: pourcentage(0) };
  const haut = Math.round(plusHaut * 100);
  return { haut: pourcentage(haut / 100), bas: pourcentage((100 - haut) / 100) };
}

/** Mini-jeu de secours (spec §10.6) : affiche l'état de `useSecours` et appelle ses actions, rien de plus. */
export default function Secours() {
  const { etat, probabilites, gagnes, fin, peutCommencer, commencer, parier } = useSecours();
  const enCours = etat?.statut === 'en-cours';
  const pourcentages = pourcentagesAffiches(probabilites);
  // Le focus suit chaque tirage : on joue toute une série au clavier
  const zoneActions = useFocusSurPhase(etat ? `${etat.statut}-${etat.paquet.length}` : 'attente');

  return (
    <div className="min-h-screen bg-[#161a4d] px-4 py-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/exploration" className="jouet-bouton px-4 py-2 no-underline">
            ← Planète
          </Link>
          <BarreCasino />
        </div>

        <header className="jouet-apparition text-center">
          <h1 className="jouet-titre m-0 text-4xl md:text-6xl">Plus haut ou plus bas</h1>
          <p className="jouet-pastille mt-3 inline-block text-lg">Secours</p>
        </header>

        <section aria-label="Table du secours" className="jouet-panneau flex flex-col gap-4 px-5 py-4">
          {etat === null ? (
            <p className="m-0 text-lg">
              Devine si la carte suivante sera plus haute ou plus basse. Chaque bonne réponse rapporte {GAIN_SECOURS}{' '}
              tokens, jusqu'à {PLAFOND_SECOURS} tokens. Tu ne peux rien perdre !
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap justify-center gap-4">
                {!enCours && etat.precedente && <Carte carte={etat.precedente} />}
                <Carte carte={etat.courante} />
              </div>
              <p className="m-0 font-semibold">Série : {etat.serie}</p>
              <p className="m-0 font-semibold">Tokens gagnés : {gagnes}</p>
            </div>
          )}

          <p aria-live="polite" className="m-0 min-h-6 text-lg font-bold">
            {fin ? FINS[fin] : ''}
          </p>

          <div ref={zoneActions} className="flex flex-wrap items-center gap-3">
            {enCours && (
              <>
                <button type="button" className="jouet-bouton px-5 py-2" onClick={() => parier('plus-haut')}>
                  Plus haut ({pourcentages.haut})
                </button>
                <button type="button" className="jouet-bouton px-5 py-2" onClick={() => parier('plus-bas')}>
                  Plus bas ({pourcentages.bas})
                </button>
              </>
            )}
            {peutCommencer && (
              <button type="button" className="jouet-bouton px-5 py-2" onClick={commencer}>
                {etat === null ? 'Commencer une série' : 'Nouvelle série'}
              </button>
            )}
            {!enCours && !peutCommencer && <p className="m-0 font-semibold">{ACCES_RESERVE}</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
