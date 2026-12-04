import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { versOeuvreResume } from '../oeuvres/oeuvre.mapper';
import { SalleDetailDto, SalleResumeDto } from './salle.dto';
import { Salle } from './salle.entity';
import { versSalleResume } from './salle.mapper';

type SalleAvecCompte = Salle & { nbOeuvres: number };

@Injectable()
export class SallesService {
  constructor(
    @InjectRepository(Salle)
    private readonly salles: Repository<Salle>,
    @InjectRepository(Oeuvre)
    private readonly oeuvres: Repository<Oeuvre>,
  ) {}

  /** Toutes les salles, dans l'ordre du plan du musée. */
  async lister(): Promise<SalleResumeDto[]> {
    const salles = (await this.salles
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.musee', 'm')
      .loadRelationCountAndMap('s.nbOeuvres', 's.oeuvres')
      .orderBy('s.ordre', 'ASC')
      .addOrderBy('s.nom', 'ASC')
      .getMany()) as SalleAvecCompte[];
    return salles.map((salle) => versSalleResume(salle, salle.nbOeuvres));
  }

  async parSlug(slug: string): Promise<SalleDetailDto> {
    const salle = await this.salles.findOne({
      where: { slug },
      relations: { musee: true },
    });
    if (!salle) throw new NotFoundException(`Salle « ${slug} » introuvable`);
    const oeuvres = await this.oeuvres.find({
      where: { salleId: salle.id },
      order: { annee: 'ASC', titre: 'ASC' },
    });
    return {
      ...versSalleResume(salle, oeuvres.length),
      oeuvres: oeuvres.map((oeuvre) => versOeuvreResume(oeuvre, salle)),
    };
  }
}
