import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';

/** JWT signing/verification and password hashing shared by auth and guards. */
@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [TokenService, PasswordService],
  exports: [TokenService, PasswordService],
})
export class SecurityModule {}
