import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

export class ListeExpositionsQueryDto {
  /** true : seulement les expositions ouvertes aujourd'hui ; false : les autres. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  enCours?: boolean;
}
