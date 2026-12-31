import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { adminPassword } from './auth.config';

@Injectable()
export class AuthService {
  constructor(private readonly jwt: JwtService) {}

  login(username: unknown, password: unknown) {
    if (username !== 'admin' || password !== adminPassword) {
      throw new UnauthorizedException('Username atau password salah.');
    }
    return {
      access_token: this.jwt.sign({ sub: 'user-001', username, role: 'ADMIN' }),
    };
  }
}
