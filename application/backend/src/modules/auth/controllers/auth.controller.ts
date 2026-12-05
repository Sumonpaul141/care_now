import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Ip,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import type { AuthUser } from '../../../common/types/auth-user.type';
import type {
  AuthResponseDto,
  AuthTokensDto,
  OtpChallengeResponseDto,
} from '../dtos/response/auth.response.dto';
import type { UserResponseDto } from '../dtos/response/user.response.dto';
import {
  LoginRequestDto,
  LogoutRequestDto,
  RefreshRequestDto,
  RequestContactChangeRequestDto,
  ResetPasswordRequestDto,
  UpdateProfileRequestDto,
} from '../dtos/request/credentials.request.dto';
import { RegisterRequestDto } from '../dtos/request/register.request.dto';
import { RequestOtpRequestDto } from '../dtos/request/request-otp.request.dto';
import { VerifyOtpRequestDto } from '../dtos/request/verify-otp.request.dto';
import { AuthService, type RequestContext } from '../services/auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Registration created. Verify the OTP to continue.')
  register(@Body() dto: RegisterRequestDto): Promise<OtpChallengeResponseDto> {
    return this.authService.register(dto);
  }

  @Public()
  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Verification code sent.')
  requestOtp(@Body() dto: RequestOtpRequestDto): Promise<OtpChallengeResponseDto> {
    return this.authService.requestOtp(dto);
  }

  @Public()
  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Contact verified.')
  verifyOtp(
    @Body() dto: VerifyOtpRequestDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<{
    user?: UserResponseDto;
    tokens?: AuthTokensDto;
    passwordReset?: { resetToken: string; expiresAt: Date };
  }> {
    return this.authService.verifyOtp(dto, this.context(ip, userAgent));
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Logged in.')
  login(
    @Body() dto: LoginRequestDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<AuthResponseDto> {
    return this.authService.loginWithPassword(dto, this.context(ip, userAgent));
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Session refreshed.')
  refresh(
    @Body() dto: RefreshRequestDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<AuthTokensDto> {
    return this.authService.refresh(dto, this.context(ip, userAgent));
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Logged out.')
  logout(@Body() dto: LogoutRequestDto): Promise<{ loggedOut: true }> {
    return this.authService.logout(dto);
  }

  @Public()
  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Password updated.')
  resetPassword(@Body() dto: ResetPasswordRequestDto): Promise<{ reset: true }> {
    return this.authService.resetPassword(dto);
  }

  @Get('me')
  @ResponseMessage('Profile retrieved.')
  getProfile(@CurrentUser() user: AuthUser): Promise<UserResponseDto> {
    return this.authService.getProfile(user.id);
  }

  @Patch('me')
  @ResponseMessage('Profile updated.')
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateProfileRequestDto,
  ): Promise<UserResponseDto> {
    return this.authService.updateProfile(user.id, dto);
  }

  @Post('me/contact')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Verification code sent to the new contact.')
  requestContactChange(
    @CurrentUser() user: AuthUser,
    @Body() dto: RequestContactChangeRequestDto,
  ): Promise<OtpChallengeResponseDto> {
    return this.authService.requestContactChange(user.id, dto);
  }

  private context(ip: string, userAgent?: string): RequestContext {
    return {
      ipAddress: ip || 'unknown',
      userAgent: userAgent ? userAgent.slice(0, 255) : null,
    };
  }
}
