import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { Parcours } from './parcours.entity';

@Entity('parcours_etapes')
export class EtapeParcours {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int' })
  ordre: number;

  /** Texte lu par le guide à cette étape. */
  @Column({ type: 'text', default: '' })
  commentaire: string;

  @Index()
  @ManyToOne(() => Parcours, (parcours) => parcours.etapes, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'parcoursId' })
  parcours: Parcours;

  @ManyToOne(() => Oeuvre, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'oeuvreId' })
  oeuvre: Oeuvre;
}
