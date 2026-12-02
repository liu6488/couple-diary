import { Injectable } from '@nestjs/common';
import { one, query } from '../../common/db';
import { encrypt, decrypt } from '../../common/crypto';
import { Session } from '../../common/auth';

@Injectable()
export class ProfilesService {
  async getCouple(session: Session) {
    const couple = await one(
      `SELECT id, relation_since, first_met_date, long_distance, invite_code
       FROM couples WHERE id=$1`,
      [session.coupleId],
    );
    const members = await query(
      `SELECT id, nickname, call_name, birthday, constellation, height_cm, weight_kg, size_info, preferences
       FROM members WHERE couple_id=$1 ORDER BY created_at`,
      [session.coupleId],
    );
    const anniversaries = await query(
      'SELECT * FROM anniversaries WHERE couple_id=$1 ORDER BY date',
      [session.coupleId],
    );
    const bucket = await query(
      'SELECT * FROM bucket_list WHERE couple_id=$1 ORDER BY created_at',
      [session.coupleId],
    );
    // me：当前登录成员 id，前端据此定位"我的档案"进行编辑。
    return { couple, members, anniversaries, bucketList: bucket, me: session.memberId };
  }

  /** L3 敏感字段：只有本人可读、可写；写入前 AES-GCM 加密。 */
  async getSensitive(session: Session) {
    const m = await one<{ sensitive_enc: Buffer | null }>(
      'SELECT sensitive_enc FROM members WHERE id=$1 AND couple_id=$2',
      [session.memberId, session.coupleId],
    );
    return m?.sensitive_enc ? JSON.parse(decrypt(m.sensitive_enc)) : {};
  }

  async updateSensitive(session: Session, data: object) {
    const blob = encrypt(JSON.stringify(data));
    await query(
      'UPDATE members SET sensitive_enc=$1, updated_at=now() WHERE id=$2 AND couple_id=$3',
      [blob, session.memberId, session.coupleId],
    );
    return { ok: true };
  }

  async updateMember(session: Session, patch: Record<string, any>) {
    const allowed = ['call_name', 'birthday', 'constellation', 'height_cm', 'weight_kg', 'size_info', 'preferences'];
    // preferences 为 jsonb：传对象直接入库，传字符串则包装为 { text: ... }，避免 PG 报 json 语法错误。
    const jsonFields = new Set(['preferences']);
    const entries = Object.entries(patch)
      .filter(([k, v]) => allowed.includes(k) && v !== undefined && v !== null)
      .map(([k, v]) => [k, jsonFields.has(k) && typeof v === 'string' ? { text: v } : v] as [string, any]);
    if (!entries.length) return { ok: false };
    const sets = entries.map(([k], i) => `${k}=$${i + 1}`).join(',');
    await query(
      `UPDATE members SET ${sets}, updated_at=now() WHERE id=$${entries.length + 1} AND couple_id=$${entries.length + 2}`,
      [...entries.map(([, v]) => v), session.memberId, session.coupleId],
    );
    return { ok: true };
  }

  async updateCouple(session: Session, patch: Record<string, any>) {
    // 仅 owner 可改关系锚点；任意一方均可加纪念日（此处简化）。
    const allowed = ['relation_since', 'first_met_date', 'long_distance'];
    const entries = Object.entries(patch).filter(([k]) => allowed.includes(k));
    if (!entries.length) return { ok: false };
    const sets = entries.map(([k], i) => `${k}=$${i + 1}`).join(',');
    await query(
      `UPDATE couples SET ${sets} WHERE id=$${entries.length + 1}`,
      [...entries.map(([, v]) => v), session.coupleId],
    );
    return { ok: true };
  }

  async addAnniversary(session: Session, b: { title: string; date: string; repeatYearly?: boolean; remindDays?: number }) {
    const r = await query(
      `INSERT INTO anniversaries(couple_id,title,date,repeat_yearly,remind_days)
       VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [session.coupleId, b.title, b.date, b.repeatYearly ?? true, b.remindDays ?? 7],
    );
    return r[0];
  }

  async updateAnniversary(session: Session, id: string, b: { title?: string; date?: string; remindDays?: number }) {
    const fields: string[] = [];
    const vals: any[] = [];
    if (b.title !== undefined) { vals.push(b.title); fields.push(`title=$${vals.length}`); }
    if (b.date !== undefined) { vals.push(b.date); fields.push(`date=$${vals.length}`); }
    if (b.remindDays !== undefined) { vals.push(b.remindDays); fields.push(`remind_days=$${vals.length}`); }
    if (!fields.length) return { ok: false };
    vals.push(id, session.coupleId);
    await query(
      `UPDATE anniversaries SET ${fields.join(',')} WHERE id=$${vals.length - 1} AND couple_id=$${vals.length}`,
      vals,
    );
    return { ok: true };
  }

  async removeAnniversary(session: Session, id: string) {
    await query('DELETE FROM anniversaries WHERE id=$1 AND couple_id=$2', [id, session.coupleId]);
    return { ok: true };
  }

  async addBucketItem(session: Session, b: { title: string }) {
    const r = await query(
      'INSERT INTO bucket_list(couple_id,title) VALUES($1,$2) RETURNING *',
      [session.coupleId, b.title],
    );
    return r[0];
  }

  async updateBucketItem(session: Session, id: string, b: { title?: string }) {
    if (b.title === undefined) return { ok: false };
    await query('UPDATE bucket_list SET title=$1 WHERE id=$2 AND couple_id=$3', [b.title, id, session.coupleId]);
    return { ok: true };
  }

  async toggleBucketItem(session: Session, id: string) {
    await query(
      'UPDATE bucket_list SET done=NOT done, done_at=CASE WHEN done THEN NULL ELSE now() END WHERE id=$1 AND couple_id=$2',
      [id, session.coupleId],
    );
    return { ok: true };
  }

  async removeBucketItem(session: Session, id: string) {
    await query('DELETE FROM bucket_list WHERE id=$1 AND couple_id=$2', [id, session.coupleId]);
    return { ok: true };
  }
}
