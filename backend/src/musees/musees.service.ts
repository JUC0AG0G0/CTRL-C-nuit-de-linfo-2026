import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Salle } from '../salles/salle.entity';
import { versSalleResume } from '../salles/salle.mapper';
import { MuseeDetailDto, MuseeResumeDto } from './musee.dto';
import { Musee } from './musee.entity';
import { versMuseeResume } from './musee.mapper';

type MuseeAvecCompte = Musee & { nbSalles: number };
type SalleAvecCompte = Salle & { nbOeuvres: number };

@Injectable()
export class MuseesService {
  constructor(
    @InjectRepository(Musee)
    private readonly musees: Repository<Musee>,
    @InjectRepository(Salle)
    private readonly salles: Repository<Salle>,
  ) {}

  /** Tous les musées, dans l'ordre de la planète. */
  async lister(): Promise<MuseeResumeDto[]> {
    const musees = (await this.musees
      .createQueryBuilder('m')
      .loadRelationCountAndMap('m.nbSalles', 'm.salles')
      .orderBy('m.ordre', 'ASC')
      .addOrderBy('m.nom', 'ASC')
      .getMany()) as MuseeAvecCompte[];
    return musees.map((musee) => versMuseeResume(musee, musee.nbSalles));
  }

  /** Un musée et ses salles (avec leur nombre d'œuvres). */
  async parSlug(slug: string): Promise<MuseeDetailDto> {
    const musee = await this.musees.findOneBy({ slug });
    if (!musee) throw new NotFoundException(`Musée « ${slug} » introuvable`);
    const salles = (await this.salles
      .createQueryBuilder('s')
      .loadRelationCountAndMap('s.nbOeuvres', 's.oeuvres')
      .andWhere('s.museeId = :museeId', { museeId: musee.id })
      .orderBy('s.ordre', 'ASC')
      .addOrderBy('s.nom', 'ASC')
      .getMany()) as SalleAvecCompte[];
    return {
      ...versMuseeResume(musee, salles.length),
      salles: salles.map((salle) => versSalleResume(salle, salle.nbOeuvres, musee)),
    };
  }
}
