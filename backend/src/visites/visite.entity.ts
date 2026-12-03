import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { Parcours } from '../parcours/parcours.entity';

/** Visite enregistrée par un visiteur, depuis le site ou via le serveur MCP. */
@Entity('visites')
export class Visite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  pseudo: string | null;

  /** D'où vient l'enregistrement : 'site' ou 'mcp'. */
  @Column({ type: 'varchar', length: 20, default: 'site' })
  source: string;

  @ManyToOne(() => Parcours, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parcoursId' })
  parcours: Parcours | null;

  @ManyToMany(() => Oeuvre)
  @JoinTable({
    name: 'visite_oeuvres',
    joinColumn: { name: 'visiteId' },
    inverseJoinColumn: { name: 'oeuvreId' },
  })
  oeuvres: Oeuvre[];

  @CreateDateColumn({ type: 'timestamptz' })
  creeLe: Date;
}
