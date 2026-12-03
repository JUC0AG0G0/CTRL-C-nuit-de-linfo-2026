import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { Salle } from './salle.entity';
import { SallesController } from './salles.controller';
import { SallesService } from './salles.service';

@Module({
  imports: [TypeOrmModule.forFeature([Salle, Oeuvre])],
  controllers: [SallesController],
  providers: [SallesService],
  exports: [TypeOrmModule, SallesService],
})
export class SallesModule {}
