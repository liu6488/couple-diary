import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, sessionOf } from '../../common/auth';
import { ProfilesService } from './profiles.service';

@Controller('profiles')
@UseGuards(AuthGuard)
export class ProfilesController {
  constructor(private readonly svc: ProfilesService) {}

  @Get('me')
  getCouple(@Req() req: any) {
    return this.svc.getCouple(sessionOf(req));
  }

  @Get('sensitive')
  getSensitive(@Req() req: any) {
    return this.svc.getSensitive(sessionOf(req));
  }

  @Patch('sensitive')
  updateSensitive(@Req() req: any, @Body() b: object) {
    return this.svc.updateSensitive(sessionOf(req), b);
  }

  @Patch('member')
  updateMember(@Req() req: any, @Body() b: Record<string, any>) {
    return this.svc.updateMember(sessionOf(req), b);
  }

  @Patch('couple')
  updateCouple(@Req() req: any, @Body() b: Record<string, any>) {
    return this.svc.updateCouple(sessionOf(req), b);
  }

  @Post('anniversaries')
  addAnniversary(@Req() req: any, @Body() b: any) {
    return this.svc.addAnniversary(sessionOf(req), b);
  }

  @Patch('anniversaries/:id')
  updateAnniversary(@Req() req: any, @Param('id') id: string, @Body() b: any) {
    return this.svc.updateAnniversary(sessionOf(req), id, b);
  }

  @Delete('anniversaries/:id')
  removeAnniversary(@Req() req: any, @Param('id') id: string) {
    return this.svc.removeAnniversary(sessionOf(req), id);
  }

  @Post('bucket')
  addBucket(@Req() req: any, @Body() b: { title: string }) {
    return this.svc.addBucketItem(sessionOf(req), b);
  }

  @Patch('bucket/:id')
  updateBucket(@Req() req: any, @Param('id') id: string, @Body() b: { title: string }) {
    return this.svc.updateBucketItem(sessionOf(req), id, b);
  }

  @Patch('bucket/:id/toggle')
  toggleBucket(@Req() req: any, @Param('id') id: string) {
    return this.svc.toggleBucketItem(sessionOf(req), id);
  }

  @Delete('bucket/:id')
  removeBucket(@Req() req: any, @Param('id') id: string) {
    return this.svc.removeBucketItem(sessionOf(req), id);
  }
}
