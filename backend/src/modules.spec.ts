import { describe, expect, it } from 'vitest';
import { ExpositionsModule } from './expositions/expositions.module';
import { MuseesModule } from './musees/musees.module';
import { OeuvresModule } from './oeuvres/oeuvres.module';
import { ParcoursModule } from './parcours/parcours.module';
import { SallesModule } from './salles/salles.module';
import { SeedModule } from './seed/seed.module';
import { VisitesModule } from './visites/visites.module';

describe('modules du musée', () => {
  it.each([
    ExpositionsModule,
    MuseesModule,
    OeuvresModule,
    ParcoursModule,
    SallesModule,
    SeedModule,
    VisitesModule,
  ])('%o est un module Nest', (module) => {
    expect(Reflect.getMetadataKeys(module).length).toBeGreaterThan(0);
  });
});
