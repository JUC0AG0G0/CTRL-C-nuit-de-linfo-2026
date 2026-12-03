import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Oeuvre } from './oeuvre.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Oeuvre])],
  exports: [TypeOrmModule],
})
export class OeuvresModule {}
