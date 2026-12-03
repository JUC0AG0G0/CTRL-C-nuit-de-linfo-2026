import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class SuggestionParcoursQueryDto {
  /**
   * Thèmes, slugs ou noms de salles, séparés par des virgules (accents ignorés),
   * ex. « espace,santé ». Absent : tout le musée.
   */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((theme) => theme.trim())
          .filter(Boolean)
      : value,
  )
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  themes?: string[];

  /** Durée souhaitée en minutes, de 5 à 120 (environ 4 minutes par étape). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(120)
  duree: number = 20;
}
