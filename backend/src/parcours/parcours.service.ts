import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import {
  ParcoursDetailDto,
  ParcoursProposeDto,
  ParcoursResumeDto,
} from './parcours.dto';
import { Parcours } from './parcours.entity';
import { versEtape, versParcoursResume } from './parcours.mapper';
import { SuggestionParcoursQueryDto } from './suggestion-parcours.query.dto';
import { OeuvreEnSalle, suggererParcours } from './suggestion';

type ParcoursAvecCompte = Parcours & { nbEtapes: number };

@Injectable()
export class ParcoursService {
  constructor(
    @InjectRepository(Parcours)
    private readonly parcours: Repository<Parcours>,
    @InjectRepository(Oeuvre)
    private readonly oeuvres: Repository<Oeuvre>,
  ) {}

  /** Visites guidées, de la plus courte à la plus longue. */
  async lister(): Promise<ParcoursResumeDto[]> {
    const parcours = (await this.parcours
      .createQueryBuilder('p')
      .loadRelationCountAndMap('p.nbEtapes', 'p.etapes')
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
    return {
      ...versParcoursResume(parcours, parcours.etapes.length),
      etapes: parcours.etapes.map(versEtape),
    };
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

  /** Message utile à un humain comme à une IA : il liste les thèmes valides. */
  private messageAucuneSalle(oeuvres: OeuvreEnSalle[], themes: string[]): string {
    const disponibles = [...new Set(oeuvres.map((oeuvre) => oeuvre.salle.theme))]
      .sort((a, b) => a.localeCompare(b, 'fr'))
      .join(', ');
    if (!disponibles) return 'Aucune œuvre n’est exposée pour le moment';
    return `Aucune salle ne correspond aux thèmes « ${themes.join(', ')} ». Thèmes disponibles : ${disponibles}`;
  }
}
