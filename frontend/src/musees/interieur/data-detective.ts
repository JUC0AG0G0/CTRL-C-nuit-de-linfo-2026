import type { Oeuvre } from './types';

const SCENARIOS: Readonly<Record<string, { prefixe: string; cible: string }>> = {
  louvre: { prefixe: 'LUV', cible: 'jeux-olympiques-multicontinentaux' },
  metropolitan: { prefixe: 'MET', cible: 'esport-milliard-spectateurs' },
  'musee-du-palais': { prefixe: 'PAL', cible: 'monde-virtuel-millions-joueurs' },
  'musee-egyptien': { prefixe: 'CAI', cible: 'reconstruction-ecosystemes-disparus' },
  masp: { prefixe: 'MAS', cible: 'fresque-histoire-humanite' },
};

export type ChoixVisiteur = 'acceptee' | 'verification-demandee';

export interface EntreeCatalogue {
  slug: string;
  titre: string;
  reference: string;
}

export interface EnqueteDetective {
  museeId: string;
  cibleSlug: string;
  cibleTitre: string;
  referenceCible: string;
  catalogue: EntreeCatalogue[];
  nombreInitial: number;
  nombrePropose: number;
  cleStockage: string;
}

export interface DecisionDetective {
  etatInitial: number;
  correctionProposee: number;
  choix: ChoixVisiteur;
  motif: string;
  date: string;
  preuve: string;
}

/** Produit des identifiants fictifs stables à partir des slugs, sans dépendre de l’ordre des œuvres. */
export function creerEnquete(museeId: string, oeuvres: readonly Oeuvre[]): EnqueteDetective | null {
  const scenario = SCENARIOS[museeId];
  const cible = oeuvres.find(({ slug }) => slug === scenario?.cible);
  if (!scenario || !cible || oeuvres.length === 0) return null;

  const catalogue = oeuvres.map((oeuvre) => ({
    slug: oeuvre.slug,
    titre: oeuvre.titre,
    reference: referenceInventaire(scenario.prefixe, oeuvre.slug),
  }));
  const referenceCible = catalogue.find(({ slug }) => slug === cible.slug)?.reference ?? '';

  return {
    museeId,
    cibleSlug: cible.slug,
    cibleTitre: cible.titre,
    referenceCible,
    catalogue,
    nombreInitial: catalogue.length - 1,
    nombrePropose: catalogue.length,
    cleStockage: `data-detective:${museeId}:decision:v2`,
  };
}

export function verifierPreuve(reference: string, enquete: EnqueteDetective): boolean {
  return reference === enquete.referenceCible;
}

export function lireDecision(
  stockage: Pick<Storage, 'getItem'>,
  enquete: EnqueteDetective,
): DecisionDetective | null {
  try {
    const valeur = stockage.getItem(enquete.cleStockage);
    if (!valeur) return null;
    const decision: unknown = JSON.parse(valeur);
    if (!estDecisionDetective(decision, enquete)) return null;
    return decision;
  } catch {
    return null;
  }
}

export function enregistrerDecision(
  stockage: Pick<Storage, 'setItem'>,
  enquete: EnqueteDetective,
  choix: ChoixVisiteur,
  motif: string,
): DecisionDetective {
  const decision: DecisionDetective = {
    etatInitial: enquete.nombreInitial,
    correctionProposee: enquete.nombrePropose,
    choix,
    motif: motif.trim(),
    date: new Date().toISOString(),
    preuve: enquete.referenceCible,
  };
  stockage.setItem(enquete.cleStockage, JSON.stringify(decision));
  return decision;
}

function referenceInventaire(prefixe: string, slug: string): string {
  let empreinte = 2166136261;
  for (const caractere of slug) empreinte = Math.imul(empreinte ^ caractere.charCodeAt(0), 16777619) >>> 0;
  return `${prefixe}-INV-${String(empreinte).padStart(10, '0')}`;
}

function estDecisionDetective(valeur: unknown, enquete: EnqueteDetective): valeur is DecisionDetective {
  if (typeof valeur !== 'object' || valeur === null) return false;
  const decision = valeur as Partial<DecisionDetective>;
  return (
    decision.etatInitial === enquete.nombreInitial &&
    decision.correctionProposee === enquete.nombrePropose &&
    (decision.choix === 'acceptee' || decision.choix === 'verification-demandee') &&
    typeof decision.motif === 'string' &&
    typeof decision.date === 'string' &&
    decision.preuve === enquete.referenceCible
  );
}
