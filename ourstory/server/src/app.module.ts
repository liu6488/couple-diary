import { Module } from '@nestjs/common';
import { AuthService } from './modules/auth/auth.service';
import { AuthController } from './modules/auth/auth.controller';
import { ProfilesService } from './modules/profiles/profiles.service';
import { ProfilesController } from './modules/profiles/profiles.controller';
import { DiaryService } from './modules/diary/diary.service';
import { DiaryController } from './modules/diary/diary.controller';
import { StorageService } from './modules/storage/storage.service';
import { StorageController } from './modules/storage/storage.controller';
import { DeepSeekProvider } from './modules/ai/deepseek.provider';
import { VideoProvider } from './modules/ai/video.provider';
import { AiService } from './modules/ai/ai.service';
import { AiController } from './modules/ai/ai.controller';
import { CheckinService } from './modules/checkin/checkin.service';
import { CheckinController } from './modules/checkin/checkin.controller';

@Module({
  controllers: [AuthController, ProfilesController, DiaryController, StorageController, AiController, CheckinController],
  providers: [
    AuthService,
    ProfilesService,
    DiaryService,
    StorageService,
    DeepSeekProvider,
    VideoProvider,
    AiService,
    CheckinService,
  ],
})
export class AppModule {}
