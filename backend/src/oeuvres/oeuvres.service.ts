import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { decalage, Page, paginer } from '../common/page.dto';
import { OeuvreDetailDto, OeuvreResumeDto } from './oeuvre.dto';
import { Oeuvre } from './oeuvre.entity';
import { versOeuvreDetail, versOeuvreResume } from './oeuvre.mapper';
import { RechercheOeuvresQueryDto } from './recherche-oeuvres.query.dto';

/** Échappe les jokers de LIKE (%, _) saisis par l'utilisateur. */
function motif(texte: string): string {
  return `%${texte.replace(/[\\%_]/g, '\\$&')}%`;
}

@Injectable()
export class OeuvresService {
  constructor(
    @InjectRepository(Oeuvre)
    private readonly oeuvres: Repository<Oeuvre>,
  ) {}

  async chercher(
    query: RechercheOeuvresQueryDto,
  ): Promise<Page<OeuvreResumeDto>> {
    const qb = this.oeuvres
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.salle', 's')
      .leftJoinAndSelect('s.musee', 'm');

    if (query.q?.trim()) {
      qb.andWhere(
        `(unaccent(o.titre) ILIKE unaccent(:q)
          OR unaccent(o.resume) ILIKE unaccent(:q)
          OR unaccent(COALESCE(o.domaine, '')) ILIKE unaccent(:q))`,
        { q: motif(query.q.trim()) },
      );
    }
    if (query.salle) qb.andWhere('s.slug = :salle', { salle: query.salle });
    if (query.musee) qb.andWhere('m.slug = :musee', { musee: query.musee });
    if (query.de !== undefined) qb.andWhere('o.annee >= :de', { de: query.de });
    if (query.a !== undefined) qb.andWhere('o.annee <= :a', { a: query.a });

    const { skip, take } = decalage(query);
    const [oeuvres, total] = await qb
      .orderBy('o.annee', 'ASC', 'NULLS LAST')
      .addOrderBy('o.titre', 'ASC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return paginer(
      oeuvres.map((oeuvre) => versOeuvreResume(oeuvre)),
      total,
      query,
    );
  }

  async parSlug(slug: string): Promise<OeuvreDetailDto> {
    const oeuvre = await this.oeuvres.findOne({
      where: { slug },
      relations: { salle: { musee: true } },
    });
    if (!oeuvre) throw new NotFoundException(`Œuvre « ${slug} » introuvable`);
    return versOeuvreDetail(oeuvre);
  }
}
