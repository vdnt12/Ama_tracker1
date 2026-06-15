import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Product } from './product.entity';
import { Seller } from '../sellers/entities/seller.entity';

@Entity('product_listings')
@Index(['productId'])
@Index(['sellerId'])
@Index(['totalPrice'])
@Index(['isBuyBoxWinner'])
export class ProductListing {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  productId: number;

  @ManyToOne(() => Product, (product) => product.listings)
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column()
  sellerId: number;

  @ManyToOne(() => Seller)
  @JoinColumn({ name: 'seller_id' })
  seller: Seller;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  shippingCost: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  totalPrice: number;

  @Column({ default: 'IN_STOCK' })
  stockStatus: string;

  @Column({ default: 0 })
  stockQuantity: number;

  @Column({ nullable: true })
  deliveryDays: number;

  @Column({ nullable: true })
  deliveryEstimate: string;

  @Column({ default: false })
  isPrime: boolean;

  @Column({ default: false })
  isBuyBoxWinner: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
