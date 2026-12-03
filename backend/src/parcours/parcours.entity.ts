import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { EtapeParcours } from './etape-parcours.entity';

/** Visite guidée : une suite ordonnée d'étapes commentées. */
@Entity('parcours')
export class Parcours {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 200 })
  titre: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'int' })
  dureeMinutes: number;

  @OneToMany(() => EtapeParcours, (etape) => etape.parcours, { cascade: true })
  etapes: EtapeParcours[];
}
