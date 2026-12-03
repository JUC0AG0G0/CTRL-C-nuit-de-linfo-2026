import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Exposition } from './exposition.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Exposition])],
  exports: [TypeOrmModule],
})
export class ExpositionsModule {}
