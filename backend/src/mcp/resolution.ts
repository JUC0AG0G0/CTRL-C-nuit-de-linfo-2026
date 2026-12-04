import { NotFoundException } from '@nestjs/common';
import { MuseeResumeDto } from '../musees/musee.dto';
import { MuseesService } from '../musees/musees.service';
import { OeuvreResumeDto } from '../oeuvres/oeuvre.dto';
import { OeuvresService } from '../oeuvres/oeuvres.service';
import { RechercheOeuvresQueryDto } from '../oeuvres/recherche-oeuvres.query.dto';
import { normaliser } from '../parcours/suggestion';
import { SalleResumeDto } from '../salles/salle.dto';
import { SallesService } from '../salles/salles.service';

/** Nombre d'œuvres examinées pour retrouver un titre. */
const CANDIDATS_TITRE = 20;

/**
 * Éléments dont un des noms correspond à la recherche (accents et casse ignorés).
 * Une correspondance exacte l'emporte ; sinon, on accepte un nom qui contient la recherche.
 */
export function choisir<T>(elements: T[], noms: (element: T) => string[], recherche: string): T[] {
  const cible = normaliser(recherche);
  const cles = (element: T) => noms(element).map(normaliser);
  const exacts = elements.filter((element) => cles(element).includes(cible));
  if (exacts.length > 0) return exacts;
  return elements.filter((element) => cles(element).some((cle) => cle.includes(cible)));
}

function liste(noms: string[]): string {
  return [...new Set(noms)].sort((a, b) => a.localeCompare(b, 'fr')).join(', ');
}

/**
 * Retrouve un musée, une salle ou une œuvre à partir de son nom lisible.
 * L'IA ne manipule ainsi que des noms, jamais nos identifiants internes.
 * Les messages d'erreur listent les noms possibles pour qu'elle se corrige.
 */
export class ResolveurNoms {
  constructor(
    private readonly musees: MuseesService,
    private readonly salles: SallesService,
    private readonly oeuvres: OeuvresService,
  ) {}

  async musee(nom: string): Promise<MuseeResumeDto> {
    const musees = await this.musees.lister();
    const trouves = choisir(musees, (m) => [m.nom, m.ville, m.slug], nom);
    if (trouves.length === 1) return trouves[0];
    if (trouves.length === 0) {
      throw new NotFoundException(
        `Aucun musée ne correspond à « ${nom} ». Musées disponibles : ${liste(musees.map((m) => m.nom))}`,
      );
    }
    throw new NotFoundException(
      `Plusieurs musées correspondent à « ${nom} » : ${liste(trouves.map((m) => m.nom))}. Précise le nom.`,
    );
  }

  async salle(nom: string, nomMusee?: string): Promise<SalleResumeDto> {
    const musee = nomMusee ? await this.musee(nomMusee) : undefined;
    const salles = (await this.salles.lister()).filter(
      (s) => !musee || s.musee?.nom === musee.nom,
    );
    const trouvees = choisir(salles, (s) => [s.nom, s.theme, s.slug], nom);
    if (trouvees.length === 1) return trouvees[0];
    if (trouvees.length === 0) {
      const ou = musee ? ` dans ${musee.nom}` : '';
      throw new NotFoundException(
        `Aucune salle ne correspond à « ${nom} »${ou}. Salles disponibles : ${liste(salles.map((s) => s.nom))}`,
      );
    }
    const museesConcernes = liste(trouvees.map((s) => s.musee?.nom ?? 'sans musée'));
    throw new NotFoundException(
      `Plusieurs salles correspondent à « ${nom} » (musées : ${museesConcernes}). Précise le musée.`,
    );
  }

  async oeuvre(titre: string): Promise<OeuvreResumeDto> {
    const { items } = await this.oeuvres.chercher(
      Object.assign(new RechercheOeuvresQueryDto(), { q: titre, page: 1, parPage: CANDIDATS_TITRE }),
    );
    const trouvees = choisir(items, (o) => [o.titre, o.slug], titre);
    const candidates = trouvees.length > 0 ? trouvees : items;
    if (candidates.length === 1) return candidates[0];
    if (candidates.length === 0) {
      throw new NotFoundException(
        `Aucune œuvre ne correspond à « ${titre} ». Utilise chercher_oeuvre pour trouver son titre exact.`,
      );
    }
    throw new NotFoundException(
      `Plusieurs œuvres correspondent à « ${titre} » : ${liste(candidates.map((o) => o.titre))}. Précise le titre.`,
    );
  }
}
