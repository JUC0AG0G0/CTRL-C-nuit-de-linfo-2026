import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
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
      }),
    }),
  ],
  controllers: [HealthController],
})
export class AppModule {}
