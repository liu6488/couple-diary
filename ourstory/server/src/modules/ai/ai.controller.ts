import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, sessionOf } from '../../common/auth';
import { AiService } from './ai.service';

@Controller('ai')
@UseGuards(AuthGuard)
export class AiController {
  constructor(private readonly svc: AiService) {}

  @Post('memoir')
  generateMemoir(@Req() req: any, @Body() b: { from: string; to: string; title?: string }) {
    return this.svc.generateMemoir(sessionOf(req), b);
  }

  @Get('memoirs')
  listMemoirs(@Req() req: any) {
    return this.svc.listMemoirs(sessionOf(req));
  }

  @Get('memoir/:id')
  getMemoir(@Req() req: any, @Param('id') id: string) {
    return this.svc.getMemoir(sessionOf(req), id);
  }

  @Post('memoir/:id/save')
  saveMemoir(@Req() req: any, @Param('id') id: string, @Body() b: { content: string }) {
    return this.svc.saveMemoir(sessionOf(req), id, b.content);
  }

  @Post('crop-suggest')
  cropSuggest(@Req() req: any, @Body() b: { imageUrl: string }) {
    return this.svc.cropSuggest(sessionOf(req), b.imageUrl);
  }

  @Post('video')
  generateVideo(@Req() req: any, @Body() b: { imageUrl: string; prompt: string }) {
    return this.svc.generateVideo(sessionOf(req), b);
  }

  @Get('usage')
  usage(@Req() req: any) {
    return this.svc.usage(sessionOf(req));
  }
}
