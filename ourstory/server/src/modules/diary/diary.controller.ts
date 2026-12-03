import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, sessionOf } from '../../common/auth';
import { DiaryService } from './diary.service';
import { StorageService } from '../storage/storage.service';

@Controller('diary')
@UseGuards(AuthGuard)
export class DiaryController {
  constructor(private readonly svc: DiaryService, private readonly storage: StorageService) {}

  @Get()
  list(@Req() req: any, @Query() q: any) {
    return this.svc.list(sessionOf(req), { from: q.from, to: q.to, limit: Number(q.limit) });
  }

  @Get(':id')
  get(@Req() req: any, @Param('id') id: string) {
    return this.svc.get(sessionOf(req), id);
  }

  @Post()
  create(@Req() req: any, @Body() b: any) {
    return this.svc.create(sessionOf(req), b);
  }

  @Patch(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() b: any) {
    return this.svc.update(sessionOf(req), id, b);
  }

  @Delete(':id')
  async remove(@Req() req: any, @Param('id') id: string) {
    const session = sessionOf(req);
    const keys = await this.svc.remove(session, id);
    // 删除对象存储中的物理文件（尽力而为，失败不阻塞 DB 删除）
    await Promise.all(keys.map((k) => this.storage.removeObject(session.coupleId, k)));
    return { ok: true };
  }
}
