import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOne({ where: { email } });
  }

  async createUser(userData: Partial<User>): Promise<User> {
    const user = this.userRepository.create(userData);
    return await this.userRepository.save(user);
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    await this.userRepository.update({ id }, userData);
    return await this.findById(id);
  }

  async updateNotificationPreferences(
    id: string,
    preferences: {
      notifyEmail?: boolean;
      notifyInapp?: boolean;
      alertTypesEnabled?: string[];
      theme?: string;
    },
  ): Promise<User> {
    await this.userRepository.update({ id }, preferences);
    return await this.findById(id);
  }
}
