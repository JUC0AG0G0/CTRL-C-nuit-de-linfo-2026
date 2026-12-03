import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Salle } from '../salles/salle.entity';

/**
 * Réussite de l'Humanité exposée dans le musée (2006 → 2046).
 * `annee` et `salle` sont volontairement nullables : les anomalies de données
 * doivent rester possibles pour le défi Data Detective.
 */
@Entity('oeuvres')
export class Oeuvre {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 200 })
  titre: string;

  @Index()
  @Column({ type: 'int', nullable: true })
  annee: number | null;

  /** Texte court pour les cartes et les listes. */
  @Column({ type: 'text', default: '' })
  resume: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  domaine: string | null;

  /** Pays, organisation ou personnes à l'origine de la réussite. */
  @Column({ type: 'varchar', length: 200, nullable: true })
  origine: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  imageAlt: string | null;

  /** Œuvre rare : débloquée par le jackpot du jeu. */
  @Column({ type: 'boolean', default: false })
  rare: boolean;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  salleId: string | null;

  @ManyToOne(() => Salle, (salle) => salle.oeuvres, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'salleId' })
  salle: Salle | null;
}
