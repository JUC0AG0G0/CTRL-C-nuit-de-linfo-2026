import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Oeuvre } from './oeuvre.entity';
import { OeuvresController } from './oeuvres.controller';
import { OeuvresService } from './oeuvres.service';

@Module({
  imports: [TypeOrmModule.forFeature([Oeuvre])],
  controllers: [OeuvresController],
  providers: [OeuvresService],
  exports: [TypeOrmModule, OeuvresService],
})
export class OeuvresModule {}
