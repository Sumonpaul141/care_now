import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

const PASSWORD_ROUNDS = 12;
const OTP_ROUNDS = 10;

/** bcrypt hashing for passwords and OTPs (NFR-SEC-02). */
@Injectable()
export class PasswordService {
  hashPassword(value: string): Promise<string> {
    return bcrypt.hash(value, PASSWORD_ROUNDS);
  }

  comparePassword(value: string, hash: string): Promise<boolean> {
    return bcrypt.compare(value, hash);
  }

  hashOtp(value: string): Promise<string> {
    return bcrypt.hash(value, OTP_ROUNDS);
  }

  compareOtp(value: string, hash: string): Promise<boolean> {
    return bcrypt.compare(value, hash);
  }
}
