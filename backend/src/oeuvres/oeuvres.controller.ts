import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiPageResponse } from '../common/api-page-response.decorator';
import { ErreurDto } from '../common/erreur.dto';
import { Page } from '../common/page.dto';
import { OeuvreDetailDto, OeuvreResumeDto } from './oeuvre.dto';
import { OeuvresService } from './oeuvres.service';
import { RechercheOeuvresQueryDto } from './recherche-oeuvres.query.dto';

@ApiTags('oeuvres')
@Controller('oeuvres')
export class OeuvresController {
  constructor(private readonly oeuvresService: OeuvresService) {}

  /** Recherche paginée, triée par année puis par titre. */
  @Get()
  @ApiBadRequestResponse({
    description: 'Paramètres invalides',
    type: ErreurDto,
  })
  @ApiPageResponse(OeuvreResumeDto)
  chercher(
    @Query() query: RechercheOeuvresQueryDto,
  ): Promise<Page<OeuvreResumeDto>> {
    return this.oeuvresService.chercher(query);
  }

  /** Fiche complète d'une œuvre. */
  @Get(':slug')
  @ApiNotFoundResponse({ description: 'Œuvre introuvable', type: ErreurDto })
  parSlug(@Param('slug') slug: string): Promise<OeuvreDetailDto> {
    return this.oeuvresService.parSlug(slug);
  }
}
