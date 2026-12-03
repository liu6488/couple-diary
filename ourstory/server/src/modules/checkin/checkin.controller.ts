import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, sessionOf } from '../../common/auth';
import { CheckinService } from './checkin.service';

/** /checkin：任务由一方创建、指定另一方执行；任务与记录全部按 couple_id 隔离。 */
@Controller('checkin')
@UseGuards(AuthGuard)
export class CheckinController {
  constructor(private readonly svc: CheckinService) {}

  @Post('tasks')
  create(@Req() req: any, @Body() b: any) {
    return this.svc.create(sessionOf(req), b);
  }

  @Get('tasks')
  list(@Req() req: any, @Query('scope') scope?: string) {
    return this.svc.list(sessionOf(req), scope === 'created' ? 'created' : 'assigned');
  }

  @Patch('tasks/:id')
  update(@Req() req: any, @Param('id') id: string, @Body() b: any) {
    return this.svc.updateTask(sessionOf(req), id, b);
  }

  @Post('tasks/:id/checkins')
  checkin(@Req() req: any, @Param('id') id: string, @Body() b: any) {
    return this.svc.checkin(sessionOf(req), id, b);
  }

  @Get('tasks/:id/records')
  records(@Req() req: any, @Param('id') id: string) {
    return this.svc.records(sessionOf(req), id);
  }

  @Post('tasks/:id/remind')
  remind(@Req() req: any, @Param('id') id: string) {
    return this.svc.remind(sessionOf(req), id);
  }

  @Get('notifications')
  notifications(@Req() req: any) {
    return this.svc.notifications(sessionOf(req));
  }

  @Patch('notifications/:id/read')
  read(@Req() req: any, @Param('id') id: string) {
    return this.svc.readNotification(sessionOf(req), id);
  }
}
