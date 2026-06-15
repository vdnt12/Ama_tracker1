import { Controller, Get, Patch, Body, Param, UseGuards, Request } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/settings')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getSettings(@Request() req) {
    return await this.usersService.findById(req.user.userId);
  }

  @Patch()
  async updateSettings(@Request() req, @Body() settings: any) {
    return await this.usersService.updateNotificationPreferences(req.user.userId, settings);
  }
}
