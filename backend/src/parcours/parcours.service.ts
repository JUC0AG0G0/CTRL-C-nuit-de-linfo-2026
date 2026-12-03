import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ParcoursDetailDto, ParcoursResumeDto } from './parcours.dto';
import { Parcours } from './parcours.entity';
import { versEtape, versParcoursResume } from './parcours.mapper';

type ParcoursAvecCompte = Parcours & { nbEtapes: number };

@Injectable()
export class ParcoursService {
  constructor(
    @InjectRepository(Parcours)
    private readonly parcours: Repository<Parcours>,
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
      relations: { etapes: { oeuvre: { salle: true } } },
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
}
