import { Module } from '@nestjs/common';
import { OeuvresModule } from '../oeuvres/oeuvres.module';
import { ParcoursModule } from '../parcours/parcours.module';
import { SallesModule } from '../salles/salles.module';
import { McpController } from './mcp.controller';
import { OutilsMusee } from './outils-musee';

@Module({
  imports: [SallesModule, OeuvresModule, ParcoursModule],
  controllers: [McpController],
  providers: [OutilsMusee],
})
export class McpModule {}
