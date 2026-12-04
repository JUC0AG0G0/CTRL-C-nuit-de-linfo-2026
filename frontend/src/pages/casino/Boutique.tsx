import BarreCasino from '../../components/casino/BarreCasino';
import CarteIllustree from '../../components/casino/CarteIllustree';
import RetourPlanete from '../../components/RetourPlanete';
import { RARETES, remboursement } from '../../casino/boutique/boosters';
import { type CarteOuverte, useBoutique } from '../../casino/boutique/useBoutique';
import { pourcentage } from '../../casino/coach/messages';
import { useFocusSurPhase } from '../../casino/commun/useFocusSurPhase';
import { rarete } from '../../casino/commun/cartes';
import { PRIX_BOOSTER, REMBOURSEMENT_DOUBLON, TAILLE_BOOSTER, TAUX_RARETE } from '../../casino/economie.config';
import type { Rarete } from '../../casino/types';

const NOMS_RARETES: Readonly<Record<Rarete, { court: string; detail: string }>> = {
  commune: { court: 'Commune', detail: 'Commune (2 à 10)' },
  rare: { court: 'Rare', detail: 'Rare (valet, dame, roi)' },
  legendaire: { court: 'Légendaire', detail: 'Légendaire (as)' },
};

function TableauTaux() {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="mb-2 text-left text-lg font-bold">Ce que contient un booster</caption>
      <thead>
        <tr>
          <th scope="col" className="py-1 pr-3">
            Rareté
          </th>
          <th scope="col" className="py-1 pr-3">
            Chance par carte
          </th>
          <th scope="col" className="py-1">
            Doublon recyclé
          </th>
        </tr>
      </thead>
      <tbody>
        {RARETES.map((r) => (
          <tr key={r} className="border-t-2 border-[var(--encre)]/20">
            <th scope="row" className="py-1 pr-3 font-semibold">
              {NOMS_RARETES[r].detail}
            </th>
            <td className="py-1 pr-3">{pourcentage(TAUX_RARETE[r])}</td>
            <td className="py-1">{`+${REMBOURSEMENT_DOUBLON[r]} tokens`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CarteBooster({ carte, doublon, retournee }: Readonly<CarteOuverte & { retournee: boolean }>) {
  if (!retournee) return <CarteIllustree cachee />;
  return (
    <span className="flex flex-col items-center gap-1 motion-safe:animate-[casino-retournement_400ms_ease-out]">
      <CarteIllustree carte={carte} />
      <span className="jouet-pastille text-sm">{NOMS_RARETES[rarete(carte.valeur)].court}</span>
      {doublon && <span className="text-sm font-bold">{`Doublon : +${remboursement([carte.code])} tokens`}</span>}
    </span>
  );
}

/** Boutique du casino (spec §6.3) : affiche l'état de `useBoutique` et appelle `acheter()`, rien de plus. */
export default function Boutique() {
  const { phase, cartes, retournees, rembourse, peutAcheter, acheter } = useBoutique();
  // Le bouton est désactivé pendant l'ouverture : le focus y revient ensuite pour enchaîner au clavier
  const zoneAchat = useFocusSurPhase(phase);

  return (
    <div className="min-h-screen bg-[#161a4d] px-4 py-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RetourPlanete />
          <BarreCasino />
        </div>

        <header className="jouet-apparition text-center">
          <h1 className="jouet-titre m-0 text-4xl md:text-6xl">Boutique</h1>
          <p className="jouet-pastille mt-3 inline-block text-lg">{`Booster de ${TAILLE_BOOSTER} cartes`}</p>
        </header>

        <section aria-label="Taux de rareté" className="jouet-panneau px-5 py-4">
          <TableauTaux />
        </section>

        <section aria-label="Ouverture du booster" className="jouet-panneau flex flex-col gap-4 px-5 py-4">
          <div ref={zoneAchat} className="flex flex-wrap items-center gap-3">
            <button type="button" className="jouet-bouton px-5 py-2" disabled={!peutAcheter} onClick={acheter}>
              {`Acheter un booster (${PRIX_BOOSTER} tokens)`}
            </button>
            {phase !== 'ouverture' && !peutAcheter && (
              <p className="m-0 font-semibold">{`Il te faut ${PRIX_BOOSTER} tokens`}</p>
            )}
          </div>

          {cartes.length > 0 && (
            <ul aria-label="Cartes du booster" className="m-0 flex list-none flex-wrap justify-center gap-4 p-0">
              {cartes.map((ouverte, i) => (
                <li key={ouverte.cle}>
                  <CarteBooster {...ouverte} retournee={i < retournees} />
                </li>
              ))}
            </ul>
          )}

          <p aria-live="polite" className="m-0 min-h-6 text-lg font-bold">
            {phase === 'terminee' ? `Doublons recyclés : +${rembourse} tokens` : ''}
          </p>
        </section>
      </div>
    </div>
  );
}
