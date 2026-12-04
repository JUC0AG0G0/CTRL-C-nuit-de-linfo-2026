import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { Exposition } from '../expositions/exposition.entity';
import { Musee } from '../musees/musee.entity';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { EtapeParcours } from '../parcours/etape-parcours.entity';
import { Parcours } from '../parcours/parcours.entity';
import { Salle } from '../salles/salle.entity';
import expositionsData from './data/expositions.json';
import museesData from './data/musees.json';
import oeuvresData from './data/oeuvres.json';
import parcoursData from './data/parcours.json';
import sallesData from './data/salles.json';
import {
  SeedExposition,
  SeedMusee,
  SeedOeuvre,
  SeedParcours,
  SeedSalle,
} from './seed.types';

// Typage des JSON : une entrée mal formée casse le typecheck de la CI.
const MUSEES: SeedMusee[] = museesData;
const SALLES: SeedSalle[] = sallesData;
const OEUVRES: SeedOeuvre[] = oeuvresData;
const EXPOSITIONS: SeedExposition[] = expositionsData;
const PARCOURS: SeedParcours[] = parcoursData;

const UPSERT_PAR_SLUG = {
  conflictPaths: ['slug'],
  skipUpdateIfNoValuesChanged: true,
};

/**
 * Charge le contenu du musée à chaque démarrage (upsert par slug, idempotent).
 * En cas d'erreur, la transaction est annulée : le back démarre quand même
 * avec les données déjà en base.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.activerExtensions();
    try {
      await this.dataSource.transaction(async (manager) => {
        const museeIds = await this.chargerMusees(manager);
        const salleIds = await this.chargerSalles(manager, museeIds);
        const oeuvreIds = await this.chargerOeuvres(manager, salleIds);
        await this.chargerExpositions(manager, oeuvreIds);
        await this.chargerParcours(manager, oeuvreIds);
      });
      this.logger.log(
        `Contenu chargé : ${MUSEES.length} musées, ${SALLES.length} salles, ${OEUVRES.length} œuvres, ` +
          `${EXPOSITIONS.length} expositions, ${PARCOURS.length} parcours`,
      );
    } catch (erreur) {
      this.logger.error(
        'Chargement du contenu annulé, données précédentes conservées',
        erreur instanceof Error ? erreur.stack : String(erreur),
      );
    }
  }

  /** La synchro TypeORM ne crée pas les extensions Postgres. */
  private async activerExtensions(): Promise<void> {
    try {
      await this.dataSource.query('CREATE EXTENSION IF NOT EXISTS unaccent');
    } catch (erreur) {
      this.logger.warn(
        `Extension unaccent indisponible : ${erreur instanceof Error ? erreur.message : String(erreur)}`,
      );
    }
  }

  private async chargerMusees(
    manager: EntityManager,
  ): Promise<Map<string, string>> {
    if (MUSEES.length > 0) {
      await manager.upsert(
        Musee,
        MUSEES.map((musee) => ({
          slug: musee.slug,
          nom: musee.nom,
          ville: musee.ville ?? '',
          pays: musee.pays ?? '',
          continent: musee.continent ?? '',
          description: musee.description ?? '',
          ordre: musee.ordre ?? 0,
          capacite: musee.capacite ?? 10,
        })),
        UPSERT_PAR_SLUG,
      );
    }
    return this.tousLesIds(manager, Musee);
  }

  private async chargerSalles(
    manager: EntityManager,
    museeIds: Map<string, string>,
  ): Promise<Map<string, string>> {
    if (SALLES.length > 0) {
      await manager.upsert(
        Salle,
        SALLES.map((salle) => ({
          slug: salle.slug,
          nom: salle.nom,
          theme: salle.theme,
          description: salle.description ?? '',
          ordre: salle.ordre ?? 0,
          imageUrl: salle.imageUrl ?? null,
          imageAlt: salle.imageAlt ?? null,
          museeId: this.resoudre(
            salle.musee,
            museeIds,
            `Salle « ${salle.slug} » : musée`,
          ),
        })),
        UPSERT_PAR_SLUG,
      );
    }
    return this.tousLesIds(manager, Salle);
  }

  private async chargerOeuvres(
    manager: EntityManager,
    salleIds: Map<string, string>,
  ): Promise<Map<string, string>> {
    if (OEUVRES.length > 0) {
      await manager.upsert(
        Oeuvre,
        OEUVRES.map((oeuvre) => ({
          slug: oeuvre.slug,
          titre: oeuvre.titre,
          annee: oeuvre.annee ?? null,
          resume: oeuvre.resume ?? '',
          description: oeuvre.description ?? '',
          domaine: oeuvre.domaine ?? null,
          origine: oeuvre.origine ?? null,
          imageUrl: oeuvre.imageUrl ?? null,
          imageAlt: oeuvre.imageAlt ?? null,
          rare: oeuvre.rare ?? false,
          salleId: this.resoudre(
            oeuvre.salle,
            salleIds,
            `Œuvre « ${oeuvre.slug} » : salle`,
          ),
        })),
        UPSERT_PAR_SLUG,
      );
    }
    return this.tousLesIds(manager, Oeuvre);
  }

  /** Correspondance slug → id de toutes les lignes d'une table. */
  private async tousLesIds(
    manager: EntityManager,
    entite: typeof Musee | typeof Salle | typeof Oeuvre,
  ): Promise<Map<string, string>> {
    const lignes: { id: string; slug: string }[] = await manager.find(entite, {
      select: { id: true, slug: true },
    });
    return new Map(lignes.map((ligne) => [ligne.slug, ligne.id]));
  }

  private async chargerExpositions(
    manager: EntityManager,
    oeuvreIds: Map<string, string>,
  ): Promise<void> {
    if (EXPOSITIONS.length === 0) return;
    await manager.upsert(
      Exposition,
      EXPOSITIONS.map((expo) => ({
        slug: expo.slug,
        titre: expo.titre,
        description: expo.description ?? '',
        dateDebut: expo.dateDebut,
        dateFin: expo.dateFin,
        imageUrl: expo.imageUrl ?? null,
        imageAlt: expo.imageAlt ?? null,
      })),
      UPSERT_PAR_SLUG,
    );
    const idParSlug = await this.idsParSlug(
      manager,
      Exposition,
      EXPOSITIONS.map((expo) => expo.slug),
    );
    for (const expo of EXPOSITIONS) {
      // save() remplace la liste d'œuvres de l'expo par celle du JSON
      await manager.save(Exposition, {
        id: idParSlug.get(expo.slug),
        oeuvres: this.resoudreOeuvres(
          expo.oeuvres,
          oeuvreIds,
          `Exposition « ${expo.slug} »`,
        ).map((id) => ({ id })),
      });
    }
  }

  private async chargerParcours(
    manager: EntityManager,
    oeuvreIds: Map<string, string>,
  ): Promise<void> {
    if (PARCOURS.length === 0) return;
    await manager.upsert(
      Parcours,
      PARCOURS.map((parcours) => ({
        slug: parcours.slug,
        titre: parcours.titre,
        description: parcours.description ?? '',
        dureeMinutes: parcours.dureeMinutes,
      })),
      UPSERT_PAR_SLUG,
    );
    const idParSlug = await this.idsParSlug(
      manager,
      Parcours,
      PARCOURS.map((parcours) => parcours.slug),
    );

    // Les étapes n'ont pas d'identité propre : on les recrée à chaque chargement.
    await manager
      .createQueryBuilder()
      .delete()
      .from(EtapeParcours)
      .where('"parcoursId" IN (:...ids)', { ids: [...idParSlug.values()] })
      .execute();

    const etapes = PARCOURS.flatMap((parcours) =>
      parcours.etapes.flatMap((etape, index) => {
        const oeuvreId = oeuvreIds.get(etape.oeuvre);
        if (!oeuvreId) {
          this.logger.warn(
            `Parcours « ${parcours.slug} » : œuvre « ${etape.oeuvre} » introuvable, étape ignorée`,
          );
          return [];
        }
        return [
          {
            ordre: index + 1,
            commentaire: etape.commentaire ?? '',
            parcours: { id: idParSlug.get(parcours.slug) },
            oeuvre: { id: oeuvreId },
          },
        ];
      }),
    );
    if (etapes.length > 0) {
      await manager.insert(EtapeParcours, etapes);
    }
  }

  /** Id du parent désigné par son slug (null s'il manque ou est inconnu). */
  private resoudre(
    slug: string | null | undefined,
    ids: Map<string, string>,
    contexte: string,
  ): string | null {
    if (!slug) return null;
    const id = ids.get(slug);
    if (!id) {
      this.logger.warn(`${contexte} « ${slug} » introuvable`);
      return null;
    }
    return id;
  }

  private resoudreOeuvres(
    slugs: string[],
    oeuvreIds: Map<string, string>,
    contexte: string,
  ): string[] {
    return slugs.flatMap((slug) => {
      const id = oeuvreIds.get(slug);
      if (!id) {
        this.logger.warn(`${contexte} : œuvre « ${slug} » introuvable, ignorée`);
        return [];
      }
      return [id];
    });
  }

  private async idsParSlug(
    manager: EntityManager,
    entite: typeof Exposition | typeof Parcours,
    slugs: string[],
  ): Promise<Map<string, string>> {
    const lignes: { id: string; slug: string }[] = await manager.find(entite, {
      where: { slug: In(slugs) },
      select: { id: true, slug: true },
    });
    return new Map(lignes.map((ligne) => [ligne.slug, ligne.id]));
  }
}
