import { Injectable, OnModuleInit } from '@nestjs/common';
import { Client } from 'minio';
import { env } from '../../common/env';

@Injectable()
export class StorageService implements OnModuleInit {
  private client: Client;

  constructor() {
    this.client = new Client({
      endPoint: new URL(env.MINIO_ENDPOINT).hostname,
      port: Number(new URL(env.MINIO_ENDPOINT).port || 80),
      useSSL: env.MINIO_ENDPOINT.startsWith('https'),
      accessKey: env.MINIO_USER,
      secretKey: env.MINIO_PASSWORD,
      pathStyle: true,
    });
  }

  private ready = false;

  async onModuleInit() {
    // 对象存储是素材能力依赖，非核心日记能力。连接失败时降级（只警告不崩溃），
    // 让档案/日记/回忆录等核心 API 在 MinIO 不可用时仍可启动。
    try {
      const exists = await this.client.bucketExists(env.MINIO_BUCKET);
      if (!exists) await this.client.makeBucket(env.MINIO_BUCKET);
      this.ready = true;
      // 私有桶：不做任何匿名/公开读策略。
    } catch (e: any) {
      console.warn(`[StorageService] MinIO 不可用，素材上传/读取功能暂不可用：${e?.message || e}`);
      this.ready = false;
    }
  }

  isReady() {
    return this.ready;
  }

  /** 生成私有桶的上传预签名 URL（PUT），前端直传，服务端不落地文件。 */
  async presignUpload(coupleId: string, kind: 'image' | 'video', ext: string) {
    const objectKey = `${coupleId}/${new Date().toISOString().slice(0, 7)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const url = await this.client.presignedPutObject(env.MINIO_BUCKET, objectKey, 15 * 60);
    return { uploadUrl: url, objectKey, publicUrl: `${env.PUBLIC_BASE_URL}/api/storage/object?key=${encodeURIComponent(objectKey)}` };
  }

  /** 读取走后端鉴权代理，杜绝直连公开读。 */
  async presignDownload(objectKey: string) {
    return this.client.presignedGetObject(env.MINIO_BUCKET, objectKey, 10 * 60);
  }

  /** 彻底删除对象（配合日记删除，物理清除素材）。 */
  async removeObject(objectKey: string) {
    await this.client.removeObject(env.MINIO_BUCKET, objectKey).catch(() => null);
  }
}
