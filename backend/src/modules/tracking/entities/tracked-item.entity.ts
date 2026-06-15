import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, Index, CreateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Product } from '../../products/entities/product.entity';

@Entity('tracked_items')
@Index(['userId', 'asin'], { unique: true })
@Index(['userId'])
@Index(['asin'])
export class TrackedItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column('text')
  asin: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'asin' })
  product: Product;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
