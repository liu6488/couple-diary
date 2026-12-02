import { BadRequestException, Body, Controller, Get, NotFoundException, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard, sessionOf } from '../../common/auth';
import { StorageService } from './storage.service';

@Controller('storage')
@UseGuards(AuthGuard)
export class StorageController {
  constructor(private readonly svc: StorageService) {}

  /** 获取上传授权（返回同源上传地址与 objectKey），前端直传后由后端落盘。 */
  @Post('presign')
  presign(@Req() req: any, @Body() b: { kind: 'image' | 'video'; ext: string }) {
    const s = sessionOf(req);
    return this.svc.presignUpload(s.coupleId, b.kind, (b.ext || 'jpg').replace(/[^a-z0-9]/gi, ''));
  }

  /**
   * 接收 raw body 上传：前端把文件读成 Uint8Array，用 application/octet-stream 直接 POST，
   * 避免引入 multipart 解析依赖。objectKey 从 query 传入，必须属于当前 couple。
   */
  @Post('upload')
  async upload(@Req() req: any, @Query('key') key: string) {
    const s = sessionOf(req);
    if (!key || !key.startsWith(`${s.coupleId}/`)) {
      throw new BadRequestException('无权上传该素材');
    }
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const data = Buffer.concat(chunks);
    if (!data.length) throw new BadRequestException('文件内容为空');
    if (data.length > 200 * 1024 * 1024) throw new BadRequestException('文件不能超过 200MB');
    await this.svc.save(key, data);
    return { ok: true, objectKey: key, size: data.length };
  }

  /** 私有素材读取：校验 couple 前缀后输出字节流，供 <image>/<video> 直接加载。 */
  @Get('object')
  object(@Req() req: any, @Query('key') key: string, @Res() res: any) {
    const s = sessionOf(req);
    if (!key || !key.startsWith(`${s.coupleId}/`)) {
      throw new BadRequestException('无权访问该素材');
    }
    const data = this.svc.read(key);
    if (!data) throw new NotFoundException('素材不存在');
    res.setHeader('Content-Type', this.svc.mimeOf(key));
    res.setHeader('Content-Length', data.length);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.end(data);
  }
}
