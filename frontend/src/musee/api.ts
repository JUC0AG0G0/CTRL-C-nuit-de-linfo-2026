import { SALLES, configSalle } from './salles';
import type { OeuvreDetail, OeuvreResume, Page, SalleDetail, SalleResume } from './types';

/** D'où viennent les données affichées. */
export type Source = 'api' | 'local';

export interface Resultat<T> {
  donnees: T;
  source: Source;
}

/** Erreur levée quand ni l'API ni les données locales ne connaissent la ressource. */
export class Introuvable extends Error {
  constructor(ressource: string) {
    super(`${ressource} introuvable`);
    this.name = 'Introuvable';
  }
}

/** GET JSON sur l'API (préfixe `/api`) ; lève une erreur si la réponse n'est pas OK. */
export async function lireJson<T>(chemin: string, signal?: AbortSignal): Promise<T> {
  const reponse = await fetch(`/api${chemin}`, { signal, headers: { Accept: 'application/json' } });
  if (!reponse.ok) throw new Error(`GET /api${chemin} : ${reponse.status}`);
  return (await reponse.json()) as T;
}

/** Interroge l'API, et se replie sur les données locales si elle échoue. */
async function avecRepli<T>(appel: () => Promise<T>, repli: () => T | undefined, ressource: string): Promise<Resultat<T>> {
  try {
    return { donnees: await appel(), source: 'api' };
  } catch (erreur) {
    if (erreur instanceof DOMException && erreur.name === 'AbortError') throw erreur;
    const local = repli();
    if (local === undefined) throw new Introuvable(ressource);
    return { donnees: local, source: 'local' };
  }
}

const enc = encodeURIComponent;

function oeuvresLocales(salle?: string): OeuvreDetail[] {
  const salles = salle === undefined ? SALLES : SALLES.filter((s) => s.slug === salle);
  return salles.flatMap((s) => s.oeuvres);
}

/** `GET /api/salles` : toutes les salles, dans l'ordre du plan. */
export function listerSalles(signal?: AbortSignal): Promise<Resultat<SalleResume[]>> {
  return avecRepli(
    () => lireJson<SalleResume[]>('/salles', signal),
    () => SALLES.map((s) => s.salle),
    'Salles',
  );
}

/** `GET /api/salles/:slug` : une salle et ses œuvres. */
export function recupererSalle(slug: string, signal?: AbortSignal): Promise<Resultat<SalleDetail>> {
  return avecRepli(
    () => lireJson<SalleDetail>(`/salles/${enc(slug)}`, signal),
    () => {
      const config = configSalle(slug);
      return config && { ...config.salle, oeuvres: config.oeuvres };
    },
    `Salle « ${slug} »`,
  );
}

/** `GET /api/oeuvres?salle=:slug` : œuvres d'une salle (50 au plus). */
export function listerOeuvresDeSalle(slug: string, signal?: AbortSignal): Promise<Resultat<OeuvreResume[]>> {
  return avecRepli(
    async () => (await lireJson<Page<OeuvreResume>>(`/oeuvres?salle=${enc(slug)}&parPage=50`, signal)).items,
    () => oeuvresLocales(slug),
    `Œuvres de « ${slug} »`,
  );
}

/** `GET /api/oeuvres/:slug` : fiche complète d'une œuvre. */
export function recupererOeuvre(slug: string, signal?: AbortSignal): Promise<Resultat<OeuvreDetail>> {
  return avecRepli(
    () => lireJson<OeuvreDetail>(`/oeuvres/${enc(slug)}`, signal),
    () => oeuvresLocales().find((o) => o.slug === slug),
    `Œuvre « ${slug} »`,
  );
}
