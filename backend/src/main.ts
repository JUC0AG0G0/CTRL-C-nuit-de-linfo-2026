import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ErreursFilter } from './common/erreurs.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Toutes les routes sont sous /api (le front et nginx comptent là-dessus)
  app.setGlobalPrefix('api');

  // Valide automatiquement les DTO (class-validator)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Format d'erreur unique pour toute l'API (HTTP uniquement, pas le MCP)
  app.useGlobalFilters(new ErreursFilter());

  // Swagger : uniquement en dev -> http://localhost:3000/api/docs
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('CTRL+C API')
      .setDescription("API de l'équipe CTRL+C - Nuit de l'info")
      .setVersion('1.0')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  // Arrêt propre à chaque redéploiement (SIGTERM envoyé par Docker)
  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}

// Une erreur au démarrage arrête le processus proprement (pas de promesse rejetée non gérée)
bootstrap().catch((err) => {
  console.error('Échec du démarrage', err);
  process.exit(1);
});
