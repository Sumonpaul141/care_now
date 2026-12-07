import { Module } from '@nestjs/common';
import { RefreshTokenRepository } from '../auth/repositories/refresh-token.repository';
import { AdminUserController } from './controllers/admin-user.controller';
import { AdminUserRepository } from './repositories/admin-user.repository';
import { AdminUserService } from './services/admin-user.service';

@Module({
  controllers: [AdminUserController],
  providers: [AdminUserService, AdminUserRepository, RefreshTokenRepository],
})
export class AdminModule {}
