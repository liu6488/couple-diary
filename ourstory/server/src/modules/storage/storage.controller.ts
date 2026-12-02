import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, sessionOf } from '../../common/auth';
import { StorageService } from './storage.service';

@Controller('storage')
@UseGuards(AuthGuard)
export class StorageController {
  constructor(private readonly svc: StorageService) {}

  /** 获取上传预签名地址（前端直传 MinIO，不经后端落盘） */
  @Post('presign')
  presign(@Req() req: any, @Body() b: { kind: 'image' | 'video'; ext: string }) {
    const s = sessionOf(req);
    return this.svc.presignUpload(s.coupleId, b.kind, (b.ext || 'jpg').replace(/[^a-z0-9]/gi, ''));
  }

  /** 私有对象读取：先校验 couple_id 前缀，再由后端代理签名 */
  @Get('object')
  async object(@Req() req: any, @Query('key') key: string) {
    const s = sessionOf(req);
    if (!key.startsWith(`${s.coupleId}/`)) {
      throw new Error('无权访问该素材');
    }
    return { url: await this.svc.presignDownload(key) };
  }
}
