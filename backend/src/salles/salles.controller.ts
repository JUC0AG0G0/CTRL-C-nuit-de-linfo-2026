import { Controller, Get, Param } from '@nestjs/common';
import { ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import { ErreurDto } from '../common/erreur.dto';
import { SalleDetailDto, SalleResumeDto } from './salle.dto';
import { SallesService } from './salles.service';

@ApiTags('salles')
@Controller('salles')
export class SallesController {
  constructor(private readonly sallesService: SallesService) {}

  /** Toutes les salles, dans l'ordre du plan du musée. */
  @Get()
  lister(): Promise<SalleResumeDto[]> {
    return this.sallesService.lister();
  }

  /** Une salle et ses œuvres. */
  @Get(':slug')
  @ApiNotFoundResponse({ description: 'Salle introuvable', type: ErreurDto })
  parSlug(@Param('slug') slug: string): Promise<SalleDetailDto> {
    return this.sallesService.parSlug(slug);
  }
}
