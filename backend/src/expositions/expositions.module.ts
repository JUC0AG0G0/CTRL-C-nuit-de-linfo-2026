import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Exposition } from './exposition.entity';
import { ExpositionsController } from './expositions.controller';
import { ExpositionsService } from './expositions.service';

@Module({
  imports: [TypeOrmModule.forFeature([Exposition])],
  controllers: [ExpositionsController],
  providers: [ExpositionsService],
  exports: [TypeOrmModule, ExpositionsService],
})
export class ExpositionsModule {}
