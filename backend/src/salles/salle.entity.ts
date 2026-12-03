import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';

/** Salle thématique permanente du musée (joue aussi le rôle de collection). */
@Entity('salles')
export class Salle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 200 })
  nom: string;

  @Column({ type: 'varchar', length: 120 })
  theme: string;

  @Column({ type: 'text', default: '' })
  description: string;

  /** Ordre d'affichage dans le plan du musée. */
  @Column({ type: 'int', default: 0 })
  ordre: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  imageAlt: string | null;

  @OneToMany(() => Oeuvre, (oeuvre) => oeuvre.salle)
  oeuvres: Oeuvre[];
}
