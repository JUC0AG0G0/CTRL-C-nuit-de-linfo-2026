import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Visite } from './visite.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Visite])],
  exports: [TypeOrmModule],
})
export class VisitesModule {}
