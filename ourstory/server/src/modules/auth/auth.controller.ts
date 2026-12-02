import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly svc: AuthService) {}

  @Post('register')
  register(@Body() b: { nickname: string; password: string; relationSince?: string }) {
    return this.svc.register(b);
  }

  @Post('join')
  join(@Body() b: { inviteCode: string; nickname: string; password: string }) {
    return this.svc.join(b);
  }

  @Post('login')
  login(@Body() b: { nickname: string; password: string }) {
    return this.svc.login(b);
  }

  /** 邀请链接落地页读取邀请人信息（无需登录，仅凭邀请码）。 */
  @Get('invite/:code')
  inviteInfo(@Param('code') code: string) {
    return this.svc.inviteInfo(code);
  }
}
