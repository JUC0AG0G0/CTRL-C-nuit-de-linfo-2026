import {
  Column,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';

/** Exposition éphémère : un regroupement d'œuvres sur une période donnée. */
@Entity('expositions')
export class Exposition {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 200 })
  titre: string;

  @Column({ type: 'text', default: '' })
  description: string;

  /** Format AAAA-MM-JJ (le driver pg renvoie les colonnes `date` en chaîne). */
  @Column({ type: 'date' })
  dateDebut: string;

  @Column({ type: 'date' })
  dateFin: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  imageAlt: string | null;

  @ManyToMany(() => Oeuvre)
  @JoinTable({
    name: 'exposition_oeuvres',
    joinColumn: { name: 'expositionId' },
    inverseJoinColumn: { name: 'oeuvreId' },
  })
  oeuvres: Oeuvre[];
}
