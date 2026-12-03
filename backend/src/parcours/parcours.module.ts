import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EtapeParcours } from './etape-parcours.entity';
import { Parcours } from './parcours.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Parcours, EtapeParcours])],
  exports: [TypeOrmModule],
})
export class ParcoursModule {}
