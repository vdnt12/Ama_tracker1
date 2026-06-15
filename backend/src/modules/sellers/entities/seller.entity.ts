import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { ProductListing } from '../../products/entities/product-listing.entity';

@Entity('sellers')
@Index(['name'])
@Index(['rating'])
@Index(['fulfillmentType'])
export class Seller {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ unique: true })
  slug: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ default: 0 })
  reviewsCount: number;

  @Column({ default: 'FBM' })
  fulfillmentType: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  trustScore: number;

  @Column({ default: false })
  isVerified: boolean;

  @Column({ nullable: true })
  returnPolicy: string;

  @Column({ nullable: true })
  deliverySpeed: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => ProductListing, (listing) => listing.seller)
  listings: ProductListing[];
}
