import { useEffect, useState } from 'react';
import { type Source, recupererSalle } from '../api';
import { configSalle } from '../salles';
import type { ConfigMusee, SalleChargee } from '../visite3d/types';
import { fusionnerOeuvres } from './useSalle';

export type EtatMusee =
  | { statut: 'chargement' }
  | { statut: 'erreur'; message: string }
  | { statut: 'pret'; salles: SalleChargee[]; source: Source };

/** Charge toutes les salles d'un musée en parallèle (API, sinon données locales). */
export function useMusee(musee: ConfigMusee | undefined): EtatMusee {
  const [etat, setEtat] = useState<EtatMusee>({ statut: 'chargement' });

  useEffect(() => {
    if (!musee) return;
    setEtat({ statut: 'chargement' });
    const annulation = new AbortController();
    Promise.all(
      musee.salles.map(async (s) => {
        const config = configSalle(s.salle);
        if (!config) throw new Error(`La salle « ${s.salle} » n'est pas dans le registre.`);
        const { donnees, source } = await recupererSalle(config.slug, annulation.signal);
        const salle: SalleChargee = { ...s, config, oeuvres: fusionnerOeuvres(donnees.oeuvres, config.oeuvres) };
        return { salle, source };
      }),
    )
      .then((resultats) => {
        setEtat({
          statut: 'pret',
          salles: resultats.map((r) => r.salle),
          source: resultats.some((r) => r.source === 'local') ? 'local' : 'api',
        });
      })
      .catch((erreur: Error) => {
        if (!annulation.signal.aborted) setEtat({ statut: 'erreur', message: erreur.message });
      });
    return () => annulation.abort();
  }, [musee]);

  return musee ? etat : { statut: 'erreur', message: "Ce musée n'existe pas." };
}
