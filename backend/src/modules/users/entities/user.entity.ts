import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { TrackedItem } from '../../tracking/entities/tracked-item.entity';
import { Alert } from '../../alerts/entities/alert.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ default: true })
  notifyEmail: boolean;

  @Column({ default: true })
  notifyInapp: boolean;

  @Column('text', { array: true, default: ['buybox_change', 'price_decrease'] })
  alertTypesEnabled: string[];

  @Column({ default: 'light' })
  theme: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => TrackedItem, (trackedItem) => trackedItem.user)
  trackedItems: TrackedItem[];

  @OneToMany(() => Alert, (alert) => alert.user)
  alerts: Alert[];
}
