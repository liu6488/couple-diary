import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { env, aiConfigured } from './common/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 本地 H5(5173) 跨域访问后端(3000)；生产备案后把 CORS_ORIGINS 收紧为单一备案域名。
  const allowedOrigins = env.CORS_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(Number(process.env.PORT || 3000));

  console.log('========================================');
  console.log('  二人世界 Server 已启动');
  console.log(`  Base URL: ${env.PUBLIC_BASE_URL}`);
  console.log(`  DeepSeek: ${aiConfigured ? '真实 API 已配置' : '未配置 → mock 模式（可本地联调）'}`);
  console.log(`  文本模型: ${env.DEEPSEEK_TEXT_MODEL}（旧名 deepseek-chat 已退役）`);
  console.log(`  视频生成: ${env.VIDEO_PROVIDER === 'none' ? '未启用（DeepSeek 无视频能力）' : env.VIDEO_PROVIDER}`);
  console.log('========================================');
}
bootstrap();
