import { Controller, Get, Param } from '@nestjs/common';
import { ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import { ErreurDto } from '../common/erreur.dto';
import { MuseeDetailDto, MuseeResumeDto } from './musee.dto';
import { MuseesService } from './musees.service';

@ApiTags('musees')
@Controller('musees')
export class MuseesController {
  constructor(private readonly museesService: MuseesService) {}

  /** Tous les musées, dans l'ordre de la planète. */
  @Get()
  lister(): Promise<MuseeResumeDto[]> {
    return this.museesService.lister();
  }

  /** Un musée et ses salles. */
  @Get(':slug')
  @ApiNotFoundResponse({ description: 'Musée introuvable', type: ErreurDto })
  parSlug(@Param('slug') slug: string): Promise<MuseeDetailDto> {
    return this.museesService.parSlug(slug);
  }
}
