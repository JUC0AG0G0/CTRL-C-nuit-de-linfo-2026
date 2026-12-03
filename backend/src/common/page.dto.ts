import { PaginationQueryDto } from './pagination.dto';

/** Métadonnées communes à toutes les réponses paginées. */
export class PageMetaDto {
  /** Nombre total d'éléments correspondant à la requête. */
  total: number;
  page: number;
  parPage: number;
}

export interface Page<T> extends PageMetaDto {
  items: T[];
}

export function paginer<T>(
  items: T[],
  total: number,
  query: PaginationQueryDto,
): Page<T> {
  return { items, total, page: query.page, parPage: query.parPage };
}

/** Valeurs de `skip` / `take` pour TypeORM. */
export function decalage(query: PaginationQueryDto): {
  skip: number;
  take: number;
} {
  return { skip: (query.page - 1) * query.parPage, take: query.parPage };
}
