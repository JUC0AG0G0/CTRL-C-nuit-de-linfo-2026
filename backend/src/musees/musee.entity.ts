import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Salle } from '../salles/salle.entity';

/** Musée posé sur la planète (un par continent), qui regroupe des salles. */
@Entity('musees')
export class Musee {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Même identifiant que le musée de la planète côté front. */
  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 200 })
  nom: string;

  @Column({ type: 'varchar', length: 120, default: '' })
  ville: string;

  @Column({ type: 'varchar', length: 120, default: '' })
  pays: string;

  /** Identifiant du continent sur la planète (ex. `europe`). */
  @Column({ type: 'varchar', length: 40, default: '' })
  continent: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'int', default: 0 })
  ordre: number;

  /** Nombre d'œuvres que le musée peut exposer. */
  @Column({ type: 'int', default: 10 })
  capacite: number;

  @OneToMany(() => Salle, (salle) => salle.musee)
  salles: Salle[];
}
