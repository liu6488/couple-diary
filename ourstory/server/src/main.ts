import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { env, aiConfigured } from './common/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  // 素材上传用 application/octet-stream 直传，其余接口继续用 JSON/urlencoded。
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const express: any = require('express');
  // octet-stream 不走任何 body parser，保持 stream 原样，由 StorageController 逐块读取
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // 跨域：显式白名单 + 可选的局域网私有网段放行（手机通过 WiFi/热点访问 H5）。
  // 生产备案后设 CORS_LAN=false 并把 CORS_ORIGINS 收紧为单一备案域名。
  const allowedOrigins = env.CORS_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const lanOrigin = /^https?:\/\/(?:192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?::\d+)?$/;
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || (env.CORS_LAN === 'true' && lanOrigin.test(origin))) {
        callback(null, true);
      } else {
        callback(new Error(`CORS 来源被拒绝: ${origin}`));
      }
    },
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
