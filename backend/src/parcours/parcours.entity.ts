import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { EtapeParcours } from './etape-parcours.entity';

export const SOURCE_MUSEE = 'musee';
export const SOURCE_MCP = 'mcp';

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

  /**
   * Origine du parcours : 'musee' (contenu du musée) ou 'mcp' (créé par un
   * assistant IA). Seuls les parcours du musée apparaissent dans la liste publique.
   */
  @Column({ type: 'varchar', length: 20, default: SOURCE_MUSEE })
  source: string;

  @CreateDateColumn({ type: 'timestamptz' })
  creeLe: Date;

  @OneToMany(() => EtapeParcours, (etape) => etape.parcours, { cascade: true })
  etapes: EtapeParcours[];
}
