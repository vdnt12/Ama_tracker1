import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Seller } from './entities/seller.entity';

@Injectable()
export class SellersService {
  constructor(
    @InjectRepository(Seller)
    private sellerRepository: Repository<Seller>,
  ) {}

  async findById(id: string): Promise<Seller> {
    return await this.sellerRepository.findOne({ where: { id } });
  }

  async createSeller(sellerData: Partial<Seller>): Promise<Seller> {
    const seller = this.sellerRepository.create(sellerData);
    return await this.sellerRepository.save(seller);
  }

  async updateSeller(id: string, sellerData: Partial<Seller>): Promise<Seller> {
    await this.sellerRepository.update({ id }, sellerData);
    return await this.findById(id);
  }
}
