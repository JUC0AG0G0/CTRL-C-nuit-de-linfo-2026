import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { aujourdhui } from '../common/dates';
import { versOeuvreResume } from '../oeuvres/oeuvre.mapper';
import { ExpositionDetailDto, ExpositionResumeDto } from './exposition.dto';
import { Exposition } from './exposition.entity';
import { versExpositionResume } from './exposition.mapper';
import { ListeExpositionsQueryDto } from './liste-expositions.query.dto';

@Injectable()
export class ExpositionsService {
  constructor(
    @InjectRepository(Exposition)
    private readonly expositions: Repository<Exposition>,
  ) {}

  /** Expositions triées par date de début. */
  async lister(
    query: ListeExpositionsQueryDto,
  ): Promise<ExpositionResumeDto[]> {
    const jour = aujourdhui();
    const expositions = await this.expositions.find({
      order: { dateDebut: 'ASC', titre: 'ASC' },
    });
    return expositions
      .map((exposition) => versExpositionResume(exposition, jour))
      .filter(
        (exposition) =>
          query.enCours === undefined || exposition.enCours === query.enCours,
      );
  }

  async parSlug(slug: string): Promise<ExpositionDetailDto> {
    const exposition = await this.expositions.findOne({
      where: { slug },
      relations: { oeuvres: { salle: { musee: true } } },
      order: { oeuvres: { annee: 'ASC', titre: 'ASC' } },
    });
    if (!exposition) {
      throw new NotFoundException(`Exposition « ${slug} » introuvable`);
    }
    return {
      ...versExpositionResume(exposition, aujourdhui()),
      oeuvres: exposition.oeuvres.map((oeuvre) => versOeuvreResume(oeuvre)),
    };
  }
}
