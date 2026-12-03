import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const app = {
  setGlobalPrefix: vi.fn(),
  useGlobalPipes: vi.fn(),
  useGlobalFilters: vi.fn(),
  enableShutdownHooks: vi.fn(),
  listen: vi.fn().mockResolvedValue(undefined),
};

vi.mock('@nestjs/core', () => ({
  NestFactory: { create: vi.fn(async () => app) },
}));

vi.mock('@nestjs/swagger', async (importOriginal) => {
  const original = await importOriginal<typeof import('@nestjs/swagger')>();
  return {
    ...original,
    SwaggerModule: { createDocument: vi.fn(() => ({})), setup: vi.fn() },
  };
});

vi.mock('./app.module', () => ({ AppModule: class AppModule {} }));

async function demarrer() {
  vi.resetModules();
  await import('./main');
  await vi.waitFor(() => expect(app.listen).toHaveBeenCalled());
}

describe('bootstrap', () => {
  const envInitial = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env = { ...envInitial };
  });

  it('préfixe les routes par /api et active Swagger en dev', async () => {
    process.env.NODE_ENV = 'development';
    delete process.env.PORT;
    await demarrer();

    const { SwaggerModule } = await import('@nestjs/swagger');
    // Import après demarrer() : même instance de module que celle chargée par main.ts
    const { ErreursFilter } = await import('./common/erreurs.filter');
    expect(app.setGlobalPrefix).toHaveBeenCalledWith('api');
    expect(app.useGlobalPipes).toHaveBeenCalledTimes(1);
    expect(app.useGlobalFilters).toHaveBeenCalledWith(expect.any(ErreursFilter));
    expect(app.enableShutdownHooks).toHaveBeenCalledTimes(1);
    expect(SwaggerModule.setup).toHaveBeenCalledWith('api/docs', app, {});
    expect(app.listen).toHaveBeenCalledWith(3000, '0.0.0.0');
  });

  it('désactive Swagger en production et écoute sur PORT', async () => {
    process.env.NODE_ENV = 'production';
    process.env.PORT = '4000';
    await demarrer();

    const { SwaggerModule } = await import('@nestjs/swagger');
    expect(SwaggerModule.setup).not.toHaveBeenCalled();
    expect(app.listen).toHaveBeenCalledWith('4000', '0.0.0.0');
  });

  it("affiche l'erreur et quitte avec le code 1 si le démarrage échoue", async () => {
    const erreur = new Error('base injoignable');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const exit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);

    try {
      // Même instance du mock que celle importée ensuite par main.ts
      vi.resetModules();
      const { NestFactory } = await import('@nestjs/core');
      vi.mocked(NestFactory.create).mockRejectedValueOnce(erreur);
      await import('./main');
      await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(1));

      expect(consoleError).toHaveBeenCalledWith('Échec du démarrage', erreur);
      expect(app.listen).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
      exit.mockRestore();
    }
  });
});
