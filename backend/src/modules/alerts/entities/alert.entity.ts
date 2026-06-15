import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, Index, CreateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Product } from '../../products/entities/product.entity';

@Entity('alerts')
@Index(['userId', 'createdAt'])
@Index(['userId', 'isRead'])
@Index(['asin', 'createdAt'])
export class Alert {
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

  @Column({
    type: 'enum',
    enum: ['buybox_change', 'price_increase', 'price_decrease', 'stock_change', 'new_seller'],
  })
  alertType: string;

  @Column('text')
  message: string;

  @Column({ default: false })
  isRead: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
