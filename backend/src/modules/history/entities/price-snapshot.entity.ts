import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, Index, CreateDateColumn } from 'typeorm';
import { Product } from '../../products/entities/product.entity';
import { Seller } from '../../sellers/entities/seller.entity';

@Entity('price_snapshots')
@Index(['asin', 'snapshotAt'])
@Index(['asin', 'sellerId', 'snapshotAt'])
export class PriceSnapshot {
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

  @Column('numeric', { precision: 10, scale: 2 })
  totalPrice: number;

  @Column({ default: false })
  isBuyBoxWinner: boolean;

  @Column({
    type: 'enum',
    enum: ['in_stock', 'low_stock', 'out_of_stock'],
  })
  stockStatus: string;

  @CreateDateColumn({ type: 'timestamptz' })
  snapshotAt: Date;
}
