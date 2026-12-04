import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import {
  ParcoursDetailDto,
  ParcoursProposeDto,
  ParcoursResumeDto,
} from './parcours.dto';
import { Parcours, SOURCE_MUSEE } from './parcours.entity';
import {
  versEtape,
  versParcoursDetail,
  versParcoursResume,
} from './parcours.mapper';
import { SuggestionParcoursQueryDto } from './suggestion-parcours.query.dto';
import { genererSlug } from './slug';
import { MINUTES_PAR_ETAPE, OeuvreEnSalle, suggererParcours } from './suggestion';

/** Visite à créer : les œuvres sont désignées par leur slug, dans l'ordre de passage. */
export interface NouveauParcours {
  titre: string;
  description?: string;
  etapes: { oeuvre: string; commentaire?: string }[];
}

type ParcoursAvecCompte = Parcours & { nbEtapes: number };

@Injectable()
export class ParcoursService {
  constructor(
    @InjectRepository(Parcours)
    private readonly parcours: Repository<Parcours>,
    @InjectRepository(Oeuvre)
    private readonly oeuvres: Repository<Oeuvre>,
  ) {}

  /** Visites guidées du musée, de la plus courte à la plus longue. */
  async lister(): Promise<ParcoursResumeDto[]> {
    const parcours = (await this.parcours
      .createQueryBuilder('p')
      .loadRelationCountAndMap('p.nbEtapes', 'p.etapes')
      // Les visites créées par des assistants IA restent accessibles par leur lien
      .andWhere('p.source = :source', { source: SOURCE_MUSEE })
      .orderBy('p.dureeMinutes', 'ASC')
      .addOrderBy('p.titre', 'ASC')
      .getMany()) as ParcoursAvecCompte[];
    return parcours.map((p) => versParcoursResume(p, p.nbEtapes));
  }

  async parSlug(slug: string): Promise<ParcoursDetailDto> {
    const parcours = await this.parcours.findOne({
      where: { slug },
      relations: { etapes: { oeuvre: { salle: { musee: true } } } },
      order: { etapes: { ordre: 'ASC' } },
    });
    if (!parcours) {
      throw new NotFoundException(`Parcours « ${slug} » introuvable`);
    }
    return versParcoursDetail(parcours);
  }

  /** Compose une visite sur mesure à partir des œuvres exposées (rien n'est enregistré). */
  async suggerer(query: SuggestionParcoursQueryDto): Promise<ParcoursProposeDto> {
    const oeuvres = (await this.oeuvres.find({
      where: { salleId: Not(IsNull()) },
      relations: { salle: { musee: true } },
    })) as OeuvreEnSalle[];
    const themes = query.themes ?? [];

    const proposition = suggererParcours(oeuvres, themes, query.duree);
    if (!proposition) {
      throw new NotFoundException(this.messageAucuneSalle(oeuvres, themes));
    }
    return { ...proposition, etapes: proposition.etapes.map(versEtape) };
  }

  /**
   * Prépare une visite sans l'enregistrer : vérifie que toutes les œuvres existent
   * et calcule la durée. Sert au récapitulatif à faire valider avant création.
   */
  async preparer(nouveau: NouveauParcours, source: string): Promise<Parcours> {
    const slugs = nouveau.etapes.map((etape) => etape.oeuvre);
    const oeuvres = (await this.oeuvres.find({
      where: { slug: In(slugs) },
      relations: { salle: true },
    })) as Oeuvre[];
    const parSlug = new Map(oeuvres.map((oeuvre) => [oeuvre.slug, oeuvre]));
    const inconnues = [...new Set(slugs.filter((slug) => !parSlug.has(slug)))];
    if (inconnues.length > 0) {
      throw new BadRequestException(`Œuvres introuvables : ${inconnues.join(', ')}`);
    }

    return this.parcours.create({
      slug: genererSlug(nouveau.titre),
      titre: nouveau.titre,
      description: nouveau.description ?? '',
      dureeMinutes: nouveau.etapes.length * MINUTES_PAR_ETAPE,
      source,
      etapes: nouveau.etapes.map((etape, index) => ({
        ordre: index + 1,
        commentaire: etape.commentaire ?? '',
        oeuvre: parSlug.get(etape.oeuvre),
      })),
    });
  }

  /** Enregistre une visite préparée (les étapes suivent par cascade). */
  async creer(nouveau: NouveauParcours, source: string): Promise<ParcoursDetailDto> {
    const parcours = await this.parcours.save(await this.preparer(nouveau, source));
    return versParcoursDetail(parcours);
  }

  /** Message utile à un humain comme à une IA : il liste les thèmes valides. */
  private messageAucuneSalle(oeuvres: OeuvreEnSalle[], themes: string[]): string {
    const disponibles = [...new Set(oeuvres.map((oeuvre) => oeuvre.salle.theme))]
      .sort((a, b) => a.localeCompare(b, 'fr'))
      .join(', ');
    if (!disponibles) return 'Aucune œuvre n’est exposée pour le moment';
    return `Aucune salle ne correspond aux thèmes « ${themes.join(', ')} ». Thèmes disponibles : ${disponibles}`;
  }
}
