import { Module } from '@nestjs/common';
import { AuthController } from './controllers/auth.controller';
import { OtpRepository } from './repositories/otp.repository';
import { RefreshTokenRepository } from './repositories/refresh-token.repository';
import { UserRepository } from './repositories/user.repository';
import { AuthService } from './services/auth.service';
import { LoginThrottleService } from './services/login-throttle.service';
import { OtpService } from './services/otp.service';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    OtpService,
    LoginThrottleService,
    UserRepository,
    OtpRepository,
    RefreshTokenRepository,
  ],
  exports: [AuthService, OtpService, UserRepository],
})
export class AuthModule {}
