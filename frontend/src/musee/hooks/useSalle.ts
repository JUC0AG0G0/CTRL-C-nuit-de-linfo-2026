import { useEffect, useState } from 'react';
import { type Source, recupererSalle } from '../api';
import { configSalle } from '../salles';
import type { ConfigSalle, Oeuvre, SalleDetail } from '../types';

export type EtatSalle =
  | { statut: 'chargement' }
  | { statut: 'introuvable'; message: string }
  | { statut: 'pret'; config: ConfigSalle; salle: SalleDetail; oeuvres: Oeuvre[]; source: Source };

/** Complète les œuvres de l'API avec les champs connus localement (rare, description…). */
export function fusionnerOeuvres(api: readonly Oeuvre[], locales: readonly Oeuvre[]): Oeuvre[] {
  const parSlug = new Map(locales.map((o) => [o.slug, o]));
  return api.map((o) => ({ ...parSlug.get(o.slug), ...o }));
}

/** Charge une salle (API, sinon données locales) et sa configuration d'affichage. */
export function useSalle(slug: string | undefined): EtatSalle {
  const [etat, setEtat] = useState<EtatSalle>({ statut: 'chargement' });

  useEffect(() => {
    const config = configSalle(slug);
    if (!config) {
      setEtat({ statut: 'introuvable', message: `La salle « ${slug ?? ''} » n'existe pas.` });
      return;
    }
    setEtat({ statut: 'chargement' });
    const annulation = new AbortController();
    recupererSalle(config.slug, annulation.signal)
      .then(({ donnees, source }) => {
        setEtat({
          statut: 'pret',
          config,
          salle: donnees,
          oeuvres: fusionnerOeuvres(donnees.oeuvres, config.oeuvres),
          source,
        });
      })
      .catch((erreur: Error) => {
        if (!annulation.signal.aborted) setEtat({ statut: 'introuvable', message: erreur.message });
      });
    return () => annulation.abort();
  }, [slug]);

  return etat;
}
