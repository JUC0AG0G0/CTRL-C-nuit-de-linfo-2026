import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ErreurDto } from '../common/erreur.dto';
import {
  ParcoursDetailDto,
  ParcoursProposeDto,
  ParcoursResumeDto,
} from './parcours.dto';
import { ParcoursService } from './parcours.service';
import { SuggestionParcoursQueryDto } from './suggestion-parcours.query.dto';

@ApiTags('parcours')
@Controller('parcours')
export class ParcoursController {
  constructor(private readonly parcoursService: ParcoursService) {}

  /** Visites guidées, de la plus courte à la plus longue. */
  @Get()
  lister(): Promise<ParcoursResumeDto[]> {
    return this.parcoursService.lister();
  }

  /**
   * Propose une visite guidée sur mesure selon des thèmes et une durée.
   * La visite n'est pas enregistrée.
   */
  // Déclarée avant ':slug', sinon « suggestion » serait lu comme un slug
  @Get('suggestion')
  @ApiBadRequestResponse({
    description: 'Paramètres invalides',
    type: ErreurDto,
  })
  @ApiNotFoundResponse({
    description: 'Aucune salle ne correspond aux thèmes (le message liste les thèmes valides)',
    type: ErreurDto,
  })
  suggerer(
    @Query() query: SuggestionParcoursQueryDto,
  ): Promise<ParcoursProposeDto> {
    return this.parcoursService.suggerer(query);
  }

  /** Une visite guidée et ses étapes dans l'ordre. */
  @Get(':slug')
  @ApiNotFoundResponse({ description: 'Parcours introuvable', type: ErreurDto })
  parSlug(@Param('slug') slug: string): Promise<ParcoursDetailDto> {
    return this.parcoursService.parSlug(slug);
  }
}
