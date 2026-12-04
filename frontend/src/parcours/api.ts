// Données d'une visite guidée, telles que renvoyées par GET /api/parcours/:slug.

export interface SalleRef {
  slug: string;
  nom: string;
}

export interface OeuvreResume {
  slug: string;
  titre: string;
  annee: number | null;
  resume: string;
  domaine: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  salle: SalleRef | null;
}

export interface Etape {
  ordre: number;
  commentaire: string;
  oeuvre: OeuvreResume;
}

export interface ParcoursDetail {
  slug: string;
  titre: string;
  description: string;
  dureeMinutes: number;
  nbEtapes: number;
  /** 'musee' : visite du musée ; 'mcp' : visite composée par un assistant IA. */
  source?: string;
  etapes: Etape[];
}

/** La visite n'existe pas (lien erroné ou visite supprimée). */
export class ParcoursIntrouvable extends Error {
  constructor(slug: string) {
    super(`Parcours « ${slug} » introuvable`);
    this.name = 'ParcoursIntrouvable';
  }
}

/** Une visite telle que listée par GET /api/parcours. */
export interface ParcoursResume {
  slug: string;
  titre: string;
  description: string;
  dureeMinutes: number;
  nbEtapes: number;
  source?: string;
}

export async function listerParcours(signal?: AbortSignal): Promise<ParcoursResume[]> {
  const reponse = await fetch('/api/parcours', { signal });
  if (!reponse.ok) throw new Error(`Chargement des visites impossible (HTTP ${reponse.status})`);
  return (await reponse.json()) as ParcoursResume[];
}

export async function chargerParcours(slug: string, signal?: AbortSignal): Promise<ParcoursDetail> {
  const reponse = await fetch(`/api/parcours/${encodeURIComponent(slug)}`, { signal });
  if (reponse.status === 404) throw new ParcoursIntrouvable(slug);
  if (!reponse.ok) throw new Error(`Chargement du parcours impossible (HTTP ${reponse.status})`);
  return (await reponse.json()) as ParcoursDetail;
}
