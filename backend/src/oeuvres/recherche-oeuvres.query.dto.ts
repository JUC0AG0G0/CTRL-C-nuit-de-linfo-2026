import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../common/pagination.dto';

export class RechercheOeuvresQueryDto extends PaginationQueryDto {
  /** Texte cherché dans le titre, le résumé et le domaine (accents ignorés). */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  /** Slug de la salle. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  salle?: string;

  /** Slug du musée. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  musee?: string;

  /** Année minimale (incluse). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  de?: number;

  /** Année maximale (incluse). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  a?: number;
}
