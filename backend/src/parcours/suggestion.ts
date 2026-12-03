import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { Salle } from '../salles/salle.entity';

/** Temps moyen passé devant une œuvre. */
export const MINUTES_PAR_ETAPE = 4;
export const ETAPES_MIN = 2;
export const ETAPES_MAX = 12;

/** Œuvre exposée, avec sa salle chargée. */
export type OeuvreEnSalle = Oeuvre & { salle: Salle };

export interface EtapeProposee {
  ordre: number;
  commentaire: string;
  oeuvre: OeuvreEnSalle;
}

export interface ParcoursPropose {
  titre: string;
  dureeMinutes: number;
  themes: string[];
  etapes: EtapeProposee[];
}

/** Minuscules, sans accents ni espaces autour : « Santé » → « sante ». */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
}

export function nombreEtapes(dureeMinutes: number): number {
  const etapes = Math.round(dureeMinutes / MINUTES_PAR_ETAPE);
  return Math.min(ETAPES_MAX, Math.max(ETAPES_MIN, etapes));
}

/** Une salle correspond si son thème, son slug ou son nom fait partie des thèmes demandés. */
export function salleCorrespond(salle: Salle, themes: string[]): boolean {
  if (themes.length === 0) return true;
  const cles = [salle.theme, salle.slug, salle.nom].map(normaliser);
  return themes.some((theme) => cles.includes(normaliser(theme)));
}

/** Les œuvres sans année passent en dernier. */
function parAnnee(a: OeuvreEnSalle, b: OeuvreEnSalle): number {
  const ecart =
    (a.annee ?? Number.MAX_SAFE_INTEGER) - (b.annee ?? Number.MAX_SAFE_INTEGER);
  return ecart || a.titre.localeCompare(b.titre, 'fr');
}

function parSalle(a: Salle, b: Salle): number {
  return a.ordre - b.ordre || a.nom.localeCompare(b.nom, 'fr');
}

/** Ordre de passage : salle par salle selon le plan du musée, puis par année. */
function ordreDeVisite(a: OeuvreEnSalle, b: OeuvreEnSalle): number {
  return parSalle(a.salle, b.salle) || parAnnee(a, b);
}

/**
 * Choisit `nombre` œuvres en alternant entre les salles pour varier la visite,
 * puis les remet dans l'ordre de passage.
 */
export function choisirOeuvres(
  oeuvres: OeuvreEnSalle[],
  nombre: number,
): OeuvreEnSalle[] {
  const parSalleId = new Map<string, OeuvreEnSalle[]>();
  for (const oeuvre of [...oeuvres].sort(parAnnee)) {
    const file = parSalleId.get(oeuvre.salle.id) ?? [];
    file.push(oeuvre);
    parSalleId.set(oeuvre.salle.id, file);
  }
  const files = [...parSalleId.values()].sort((a, b) =>
    parSalle(a[0].salle, b[0].salle),
  );
  const plusLongue = Math.max(0, ...files.map((file) => file.length));

  const choix: OeuvreEnSalle[] = [];
  for (let rang = 0; rang < plusLongue && choix.length < nombre; rang++) {
    for (const file of files) {
      if (rang < file.length && choix.length < nombre) choix.push(file[rang]);
    }
  }
  return choix.sort(ordreDeVisite);
}

/** Texte du guide pour une étape, avec une transition quand on change de salle. */
export function commenter(
  oeuvre: OeuvreEnSalle,
  precedente: OeuvreEnSalle | undefined,
): string {
  const entete = oeuvre.annee ? `${oeuvre.titre} (${oeuvre.annee})` : oeuvre.titre;
  const presentation = oeuvre.resume ? `${entete} : ${oeuvre.resume}` : `${entete}.`;
  if (!precedente) {
    return `Bienvenue ! Commençons dans la salle « ${oeuvre.salle.nom} ». ${presentation}`;
  }
  if (precedente.salle.id !== oeuvre.salle.id) {
    return `Direction la salle « ${oeuvre.salle.nom} ». ${presentation}`;
  }
  return presentation;
}

/** « Visite de 20 min : Soigner, Explorer l'Univers et Énergie et climat » */
export function titrer(salles: Salle[], dureeMinutes: number): string {
  const noms = [...new Set(salles.map((salle) => salle.nom))];
  const liste =
    noms.length > 1
      ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`
      : noms[0];
  return `Visite de ${dureeMinutes} min : ${liste}`;
}

/**
 * Compose une visite guidée sur mesure à partir des œuvres exposées.
 * Renvoie null si aucune salle ne correspond aux thèmes demandés.
 */
export function suggererParcours(
  oeuvres: OeuvreEnSalle[],
  themes: string[],
  dureeMinutes: number,
): ParcoursPropose | null {
  const candidates = oeuvres.filter((oeuvre) =>
    salleCorrespond(oeuvre.salle, themes),
  );
  if (candidates.length === 0) return null;

  const choix = choisirOeuvres(candidates, nombreEtapes(dureeMinutes));
  return {
    titre: titrer(
      choix.map((oeuvre) => oeuvre.salle),
      dureeMinutes,
    ),
    dureeMinutes,
    themes,
    etapes: choix.map((oeuvre, index) => ({
      ordre: index + 1,
      commentaire: commenter(oeuvre, choix[index - 1]),
      oeuvre,
    })),
  };
}
