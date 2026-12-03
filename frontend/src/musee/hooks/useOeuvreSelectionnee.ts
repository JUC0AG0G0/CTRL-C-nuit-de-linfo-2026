import { useCallback, useEffect, useMemo, useState } from 'react';
import { recupererOeuvre } from '../api';
import type { Oeuvre } from '../types';

export interface OeuvreSelectionnee {
  /** Œuvre ouverte (complétée par sa fiche dès qu'elle est chargée), ou null. */
  oeuvre: Oeuvre | null;
  /** Vrai pendant le chargement de la fiche complète. */
  chargement: boolean;
  ouvrir: (slug: string) => void;
  fermer: () => void;
}

/** Gère l'œuvre ouverte dans la fiche détail et charge sa description si besoin. */
export function useOeuvreSelectionnee(oeuvres: readonly Oeuvre[]): OeuvreSelectionnee {
  const [slug, setSlug] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, Oeuvre>>({});

  const base = useMemo(() => oeuvres.find((o) => o.slug === slug) ?? null, [oeuvres, slug]);
  const complete = base !== null && (base.description !== undefined || details[base.slug] !== undefined);

  useEffect(() => {
    if (base === null || complete) return;
    const annulation = new AbortController();
    recupererOeuvre(base.slug, annulation.signal)
      .then(({ donnees }) => setDetails((d) => ({ ...d, [donnees.slug]: donnees })))
      .catch(() => {
        // Fiche indisponible : on garde le résumé.
        if (!annulation.signal.aborted) setDetails((d) => ({ ...d, [base.slug]: base }));
      });
    return () => annulation.abort();
  }, [base, complete]);

  const oeuvre = base && { ...base, ...details[base.slug] };
  const ouvrir = useCallback((s: string) => setSlug(s), []);
  const fermer = useCallback(() => setSlug(null), []);

  return { oeuvre, chargement: base !== null && !complete, ouvrir, fermer };
}
