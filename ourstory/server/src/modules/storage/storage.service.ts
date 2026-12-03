import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import fs from 'fs';
import path from 'path';

/**
 * 素材存储：本地私有目录（数据卷持久化），不依赖外部对象存储。
 * 上传/读取都经后端鉴权代理，杜绝公网直连与公开读。
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly root = path.resolve(process.env.MEDIA_DIR || path.join(process.cwd(), 'data', 'media'));

  async onModuleInit() {
    fs.mkdirSync(this.root, { recursive: true });
    console.log(`[StorageService] 本地素材目录已就绪：${this.root}`);
  }

  isReady() {
    return true;
  }

  /** 生成对象 key：coupleId/YYYY-MM/uuid.ext */
  presignUpload(coupleId: string, kind: 'image' | 'video', ext: string) {
    const safeExt = (ext || (kind === 'video' ? 'mp4' : 'jpg')).replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
    const month = new Date().toISOString().slice(0, 7);
    const objectKey = `${coupleId}/${month}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${safeExt}`;
    // uploadUrl 由控制器提供同源地址，手机/局域网都能访问
    return { objectKey, uploadUrl: '/storage/upload' };
  }

  /**
   * 校验 objectKey 确实属于当前关系空间。
   * 旧实现只判断 key.startsWith(coupleId + '/')，攻击者传入
   * `<自己>/../<他人>/file` 时 path.resolve 会归一化到他人目录，
   * 从而绕过 couple 隔离读取/覆盖别人的私有素材。
   * 这里在路径规范化后复核真实归属，并显式拒绝 `..`、反斜杠与绝对路径。
   */
  assertOwnedKey(coupleId: string, key: string): string {
    if (!key || typeof key !== 'string') throw new BadRequestException('缺少素材路径');
    if (key.includes('..') || key.includes('\\') || key.startsWith('/') || key.includes('\0')) {
      throw new BadRequestException('非法素材路径');
    }
    const base = path.resolve(this.root, coupleId);
    const target = path.resolve(this.root, key);
    if (target !== base && !target.startsWith(base + path.sep)) {
      throw new BadRequestException('无权访问该素材');
    }
    return key;
  }

  /** 把 key 解析成绝对路径，并强制限制在私有目录内，防目录穿越。 */
  private pathOf(key: string): string {
    const target = path.resolve(this.root, key);
    if (target !== this.root && !target.startsWith(this.root + path.sep)) {
      throw new BadRequestException('非法素材路径');
    }
    return target;
  }

  async save(key: string, data: Buffer) {
    const target = this.pathOf(key);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
  }

  read(key: string): Buffer | null {
    const target = this.pathOf(key);
    return fs.existsSync(target) ? fs.readFileSync(target) : null;
  }

  mimeOf(key: string): string {
    const ext = path.extname(key).toLowerCase();
    const map: Record<string, string> = {
      '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
      '.webp': 'image/webp', '.heic': 'image/heic', '.mp4': 'video/mp4', '.mov': 'video/quicktime',
      '.webm': 'video/webm',
    };
    return map[ext] || 'application/octet-stream';
  }

  async removeObject(coupleId: string, key: string) {
    try {
      // 删除同样复核归属，防止历史脏数据/伪造 key 删掉他人素材
      const target = this.pathOf(this.assertOwnedKey(coupleId, key));
      if (fs.existsSync(target)) fs.unlinkSync(target);
    } catch {
      // 删除素材失败不阻塞日记删除
    }
  }
}
