import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { EtapeParcours } from './etape-parcours.entity';
import { ParcoursController } from './parcours.controller';
import { Parcours } from './parcours.entity';
import { ParcoursService } from './parcours.service';

@Module({
  imports: [TypeOrmModule.forFeature([Parcours, EtapeParcours, Oeuvre])],
  controllers: [ParcoursController],
  providers: [ParcoursService],
  exports: [TypeOrmModule, ParcoursService],
})
export class ParcoursModule {}
