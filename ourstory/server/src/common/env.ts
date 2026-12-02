import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config();

const schema = z.object({
  DATABASE_URL: z.string().default('postgres://ourstory:ourstory_dev@localhost:5432/ourstory'),
  JWT_SECRET: z.string().min(8).default('dev-only-secret-change-me'),
  PUBLIC_BASE_URL: z.string().default('http://localhost:3000'),
  // 允许的前端来源，逗号分隔。默认含本地 H5(5173) 与后端同域(3000)；生产收紧为单一备案域名。
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000'),
  // 局域网访问：放行 RFC1918 私有网段任意端口（手机连热点/WiFi 访问 H5 用）。
  CORS_LAN: z.string().default('true'),
  MINIO_ENDPOINT: z.string().default('http://localhost:9000'),
  MINIO_USER: z.string().default('ourstory'),
  MINIO_PASSWORD: z.string().default('ourstory_dev'),
  MINIO_BUCKET: z.string().default('ourstory-media'),
  DEEPSEEK_API_KEY: z.string().default(''),
  DEEPSEEK_BASE_URL: z.string().default('https://api.deepseek.com'),
  DEEPSEEK_TEXT_MODEL: z.string().default('deepseek-flash'),
  DEEPSEEK_VISION_MODEL: z.string().default('deepseek-flash'),
  AI_MONTHLY_BUDGET_CNY: z.coerce.number().default(5),
  ENCRYPTION_KEY: z.string().default('dev-only-32-byte-encryption-key!!'),
  VIDEO_PROVIDER: z.string().default('none'),
  VIDEO_API_KEY: z.string().default(''),
});

export const env = schema.parse(process.env);

/** 是否配置了真实 DeepSeek 密钥；未配置时 AI 模块走 mock，保证本地可跑通。 */
export const aiConfigured = env.DEEPSEEK_API_KEY.length > 10;
