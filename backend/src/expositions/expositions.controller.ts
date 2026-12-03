import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ErreurDto } from '../common/erreur.dto';
import { ExpositionDetailDto, ExpositionResumeDto } from './exposition.dto';
import { ExpositionsService } from './expositions.service';
import { ListeExpositionsQueryDto } from './liste-expositions.query.dto';

@ApiTags('expositions')
@Controller('expositions')
export class ExpositionsController {
  constructor(private readonly expositionsService: ExpositionsService) {}

  /** Expositions éphémères, triées par date de début. */
  @Get()
  @ApiBadRequestResponse({
    description: 'Paramètres invalides',
    type: ErreurDto,
  })
  lister(
    @Query() query: ListeExpositionsQueryDto,
  ): Promise<ExpositionResumeDto[]> {
    return this.expositionsService.lister(query);
  }

  /** Une exposition et ses œuvres. */
  @Get(':slug')
  @ApiNotFoundResponse({ description: 'Exposition introuvable', type: ErreurDto })
  parSlug(@Param('slug') slug: string): Promise<ExpositionDetailDto> {
    return this.expositionsService.parSlug(slug);
  }
}
