import { Controller, Get, Param } from '@nestjs/common';
import { ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import { ErreurDto } from '../common/erreur.dto';
import { ParcoursDetailDto, ParcoursResumeDto } from './parcours.dto';
import { ParcoursService } from './parcours.service';

@ApiTags('parcours')
@Controller('parcours')
export class ParcoursController {
  constructor(private readonly parcoursService: ParcoursService) {}

  /** Visites guidées, de la plus courte à la plus longue. */
  @Get()
  lister(): Promise<ParcoursResumeDto[]> {
    return this.parcoursService.lister();
  }

  /** Une visite guidée et ses étapes dans l'ordre. */
  @Get(':slug')
  @ApiNotFoundResponse({ description: 'Parcours introuvable', type: ErreurDto })
  parSlug(@Param('slug') slug: string): Promise<ParcoursDetailDto> {
    return this.parcoursService.parSlug(slug);
  }
}
