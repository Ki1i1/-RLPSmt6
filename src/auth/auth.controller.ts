import { Body, Controller, Header, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @Header('Cache-Control', 'no-store')
  login(@Body() body?: { username?: unknown; password?: unknown }) {
    return this.auth.login(body?.username, body?.password);
  }
}
