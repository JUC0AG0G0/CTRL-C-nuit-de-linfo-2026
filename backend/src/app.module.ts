import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExpositionsModule } from './expositions/expositions.module';
import { HealthController } from './health.controller';
import { McpModule } from './mcp/mcp.module';
import { MuseesModule } from './musees/musees.module';
import { OeuvresModule } from './oeuvres/oeuvres.module';
import { ParcoursModule } from './parcours/parcours.module';
import { SallesModule } from './salles/salles.module';
import { SeedModule } from './seed/seed.module';
import { VisitesModule } from './visites/visites.module';

/** Connexion PostgreSQL lue depuis l'environnement (valeurs de dev par défaut). */
export function typeOrmOptions(config: ConfigService) {
  return {
    type: 'postgres' as const,
    host: config.get<string>('DB_HOST', 'localhost'),
    port: Number(config.get('DB_PORT', 5432)),
    username: config.get<string>('DB_USER', 'ctrlc'),
    password: config.get<string>('DB_PASSWORD', ''),
    database: config.get<string>('DB_NAME', 'ctrlc'),
    // Les entités des modules sont chargées automatiquement
    autoLoadEntities: true,
    // true = les tables se créent/modifient toutes seules depuis les entités
    synchronize: config.get<string>('DB_SYNC') === 'true',
  };
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: typeOrmOptions,
    }),
    MuseesModule,
    SallesModule,
    OeuvresModule,
    ExpositionsModule,
    ParcoursModule,
    VisitesModule,
    SeedModule,
    McpModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
