import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class TokenService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  generateVerificationToken(userId: string): string {
    return this.jwtService.sign(
      { sub: userId, type: 'verification' },
      {
        secret: this.configService.get('jwt.secret'),
        expiresIn: '24h',
      },
    );
  }

  generatePasswordResetToken(userId: string): string {
    return this.jwtService.sign(
      { sub: userId, type: 'password_reset' },
      {
        secret: this.configService.get('jwt.secret'),
        expiresIn: '1h',
      },
    );
  }

  // Make userId nullable in the return type
  verifyToken(token: string, expectedType: string): { userId: string | null; valid: boolean } {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('jwt.secret'),
      });
      
      if (payload.type !== expectedType) {
        return { userId: null, valid: false };
      }

      return { userId: payload.sub, valid: true };
    } catch (error) {
      return { userId: null, valid: false };
    }
  }

  generateRandomToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}