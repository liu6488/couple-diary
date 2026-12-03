import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { one, query, tx } from '../../common/db';
import { Session } from '../../common/auth';

@Injectable()
export class DiaryService {
  async list(session: Session, opts: { from?: string; to?: string; limit?: number } = {}) {
    const limit = Math.min(opts.limit || 50, 200);
    let sql = `SELECT d.*, m.nickname AS author_name,
                      COALESCE(json_agg(json_build_object('id',a.id,'kind',a.kind,'url',a.object_key)) FILTER (WHERE a.id IS NOT NULL),'[]') AS assets
               FROM diary_entries d
               JOIN members m ON m.id=d.author_id
               LEFT JOIN media_assets a ON a.entry_id=d.id
               WHERE d.couple_id=$1`;
    const params: any[] = [session.coupleId];
    if (opts.from) { params.push(opts.from); sql += ` AND d.happened_at >= $${params.length}`; }
    if (opts.to) { params.push(opts.to); sql += ` AND d.happened_at < ($${params.length}::date + INTERVAL '1 day')`; }
    sql += ` GROUP BY d.id, m.nickname ORDER BY d.happened_at DESC LIMIT $${params.length + 1}`;
    params.push(limit);
    return query(sql, params);
  }

  async get(session: Session, id: string) {
    const e = await one('SELECT * FROM diary_entries WHERE id=$1 AND couple_id=$2', [id, session.coupleId]);
    if (!e) throw new NotFoundException('日记不存在');
    const assets = await query('SELECT * FROM media_assets WHERE entry_id=$1', [id]);
    return { ...e, assets };
  }

  async create(session: Session, b: { title?: string; content: string; mood?: string; location?: string; happenedAt?: string; assets?: { kind: string; objectKey: string; mime?: string; sizeBytes?: number }[] }) {
    const content = (b.content || '').trim();
    const rawAssets = Array.isArray(b.assets) ? b.assets : [];
    // 只允许引用本关系空间的素材：否则 A 可把 B 的 objectKey 挂进自己日记，
    // 删除日记时就会连带删掉 B 的私有文件。
    for (const a of rawAssets) {
      if (!a || !['image', 'video'].includes(a.kind)) continue;
      const k = a.objectKey;
      if (typeof k !== 'string' || !k.startsWith(`${session.coupleId}/`) || k.includes('..') || k.includes('\\')) {
        throw new BadRequestException('素材引用无效');
      }
    }
    const assets = rawAssets.filter((a) => a && ['image', 'video'].includes(a.kind));
    // 与前端一致：允许「只有图片」的日记，但不允许正文和素材都为空。
    if (!content && !assets.length) throw new BadRequestException('写点什么或加张图吧');

    return tx(async (c) => {
      const entry = (
        await c.query(
          `INSERT INTO diary_entries(couple_id,author_id,title,content,mood,location,happened_at)
           VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [session.coupleId, session.memberId, b.title || null, content, b.mood || null, b.location || null, b.happenedAt || new Date().toISOString()],
        )
      ).rows[0];
      for (const a of assets) {
        if (!['image', 'video'].includes(a.kind)) continue;
        await c.query(
          `INSERT INTO media_assets(couple_id,entry_id,kind,object_key,mime,size_bytes)
           VALUES($1,$2,$3,$4,$5,$6)`,
          [session.coupleId, entry.id, a.kind, a.objectKey, a.mime || null, a.sizeBytes || 0],
        );
      }
      return entry;
    });
  }

  async update(session: Session, id: string, patch: { title?: string; content?: string; mood?: string; location?: string }) {
    const own = await one('SELECT author_id FROM diary_entries WHERE id=$1 AND couple_id=$2', [id, session.coupleId]);
    if (!own) throw new NotFoundException('日记不存在');
    if (own.author_id !== session.memberId) throw new ForbiddenException('只能编辑自己的日记');
    const allowed = ['title', 'content', 'mood', 'location'];
    const entries = Object.entries(patch).filter(([k]) => allowed.includes(k));
    if (!entries.length) return { ok: false };
    const sets = entries.map(([k], i) => `${k}=$${i + 1}`).join(',');
    await query(
      `UPDATE diary_entries SET ${sets}, updated_at=now() WHERE id=$${entries.length + 1} AND couple_id=$${entries.length + 2}`,
      [...entries.map(([, v]) => v), id, session.coupleId],
    );
    return { ok: true };
  }

  /** 删除时同时清掉 MinIO 对象（由 controller 调用 storage）。 */
  async remove(session: Session, id: string) {
    const assets = await query<{ object_key: string }>('SELECT object_key FROM media_assets WHERE entry_id=$1', [id]);
    await query('DELETE FROM diary_entries WHERE id=$1 AND couple_id=$2', [id, session.coupleId]);
    return assets.map((a) => a.object_key);
  }
}
