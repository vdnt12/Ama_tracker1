import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
} from 'typeorm';
import { Product } from './product.entity';
import { Seller } from '../../sellers/entities/seller.entity';

@Entity('listings')
@Index(['asin', 'sellerId'], { unique: true })
@Index(['asin', 'isBuyBoxWinner'])
@Index(['sellerId'])
@Index(['asin'])
export class Listing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  asin: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'asin' })
  product: Product;

  @Column('uuid')
  sellerId: string;

  @ManyToOne(() => Seller)
  @JoinColumn({ name: 'seller_id' })
  seller: Seller;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0 })
  shippingCost: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, generated: 'STORED', asExpression: 'price + shipping_cost' })
  totalPrice: number;

  @Column({
    type: 'enum',
    enum: ['in_stock', 'low_stock', 'out_of_stock'],
    default: 'in_stock',
  })
  stockStatus: string;

  @Column({ nullable: true })
  deliveryDays: number;

  @Column({ default: false })
  isBuyBoxWinner: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
