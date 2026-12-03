import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { env } from './env';

export interface Session {
  memberId: string;
  coupleId: string;
  role: 'owner' | 'partner';
}

export function signSession(s: Session): string {
  return jwt.sign(s, env.JWT_SECRET, { expiresIn: '30d' });
}

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const header: string = req.headers.authorization || '';
    // 仅 /storage/object 允许 query token：图片/视频的 src 无法带 Authorization 头。
    // 其余接口一律要求 header，避免 token 出现在 URL 中被访问日志 / Referer 记录。
    const reqPath: string = req.path || String(req.url || '').split('?')[0] || '';
    const allowQueryToken = reqPath.startsWith('/storage/object');
    const queryToken = allowQueryToken && typeof req.query?.token === 'string' ? req.query.token : '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : queryToken;
    if (!token) throw new UnauthorizedException('未登录');
    try {
      (req as any).session = jwt.verify(token, env.JWT_SECRET) as Session;
      return true;
    } catch {
      throw new UnauthorizedException('登录已过期');
    }
  }
}

/**
 * 从请求中取出已鉴权的会话。
 * 项目内所有 controller 均以 @Req() 传入裸 Request（AuthGuard 已把 session 挂到 req.session）。
 * 同时兼容 ExecutionContext 入参，便于将来写拦截器/守卫时复用。
 */
export function sessionOf(reqOrCtx: any): Session {
  const req = typeof reqOrCtx?.switchToHttp === 'function'
    ? reqOrCtx.switchToHttp().getRequest()
    : reqOrCtx;
  return req.session as Session;
}
