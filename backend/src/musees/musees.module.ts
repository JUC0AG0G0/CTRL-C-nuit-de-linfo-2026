import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Salle } from '../salles/salle.entity';
import { Musee } from './musee.entity';
import { MuseesController } from './musees.controller';
import { MuseesService } from './musees.service';

@Module({
  imports: [TypeOrmModule.forFeature([Musee, Salle])],
  controllers: [MuseesController],
  providers: [MuseesService],
  exports: [TypeOrmModule, MuseesService],
})
export class MuseesModule {}
