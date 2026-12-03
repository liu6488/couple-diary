import { BadRequestException, Injectable } from '@nestjs/common';
import { query } from '../../common/db';
import { Session } from '../../common/auth';
import { env } from '../../common/env';
import { DeepSeekProvider } from './deepseek.provider';
import { VideoProvider } from './video.provider';

@Injectable()
export class AiService {
  constructor(private readonly ds: DeepSeekProvider, private readonly video: VideoProvider) {}

  /** 月度额度检查：按 couple 当月 ai_usage 累计成本。 */
  private async budgetLeft(coupleId: string): Promise<number> {
    const r = await query<{ total: string }>(
      `SELECT COALESCE(sum(cost_cny),0)::text AS total FROM ai_usage
       WHERE couple_id=$1 AND created_at >= date_trunc('month', now())`,
      [coupleId],
    );
    return env.AI_MONTHLY_BUDGET_CNY - Number(r[0]?.total || 0);
  }

  private async recordUsage(session: Session, kind: string, model: string, usage: any) {
    await query(
      `INSERT INTO ai_usage(couple_id,user_id,kind,model,tokens_in,tokens_out,cache_hit_in,cost_cny,peak)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [session.coupleId, session.memberId, kind, model, usage.tokensIn, usage.tokensOut, usage.cacheHitIn, usage.costCny, usage.peak],
    );
  }

  /** 流程 C：回忆录文本生成。输入日记文本+档案标签，输出叙事草稿。 */
  async generateMemoir(session: Session, b: { from: string; to: string; title?: string }) {
    const left = await this.budgetLeft(session.coupleId);
    if (left <= 0) throw new BadRequestException('本月 AI 额度已用完，请下月再试或调整预算');

    // 用 [from 00:00, to+1天 00:00) 左闭右开，避免 BETWEEN 把结束日当天的日记排除掉
    const entries = await query<any>(
      `SELECT to_char(happened_at,'YYYY-MM-DD') AS day, title, content, mood, location
       FROM diary_entries
       WHERE couple_id=$1 AND happened_at >= $2::date AND happened_at < ($3::date + INTERVAL '1 day')
       ORDER BY happened_at`,
      [session.coupleId, b.from, b.to],
    );
    const couple = await query<any>(
      `SELECT relation_since, first_met_date FROM couples WHERE id=$1`,
      [session.coupleId],
    );
    if (!entries.length) {
      throw new BadRequestException('这段时间还没有日记哦。先去「记一笔」写下日常，再回来生成回忆录吧 ♥');
    }

    const system = `你是一位温柔的私人回忆录撰写者。把情侣的日常琐事写成一篇温暖、具体、不夸张的回忆录。
要求：按时间顺序；保留真实细节（日期、地点、天气、食物、对话），不编造未提供的事件；
语气平实亲密，避免过度抒情；用 Markdown 输出，含一个标题与若干小节。`;
    const user = `关系信息：${JSON.stringify(couple[0] || {})}
时间范围：${b.from} 至 ${b.to}
日记素材（JSON）：
${JSON.stringify(entries)}`;

    const res = await this.ds.chat({ system, user, maxTokens: 4000 });
    await this.recordUsage(session, 'memoir', env.DEEPSEEK_TEXT_MODEL, res.usage);

    const inserted = await query<any>(
      `INSERT INTO memories(couple_id,title,period_start,period_end,content_md,model,tokens_in,tokens_out,cost_cny,status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'draft') RETURNING id, title, created_at`,
      [session.coupleId, b.title || '我们的回忆录', b.from, b.to, res.content, env.DEEPSEEK_TEXT_MODEL, res.usage.tokensIn, res.usage.tokensOut, res.usage.costCny],
    );
    return { ...inserted[0], usage: res.usage, mocked: res.mocked };
  }

  async listMemoirs(session: Session) {
    return query(
      'SELECT id,title,period_start,period_end,status,cost_cny,created_at FROM memories WHERE couple_id=$1 ORDER BY created_at DESC',
      [session.coupleId],
    );
  }

  async getMemoir(session: Session, id: string) {
    const r = await query('SELECT * FROM memories WHERE id=$1 AND couple_id=$2', [id, session.coupleId]);
    return r[0] || null;
  }

  async saveMemoir(session: Session, id: string, content: string) {
    await query(
      `UPDATE memories SET content_md=$1, status='saved', updated_at=now() WHERE id=$2 AND couple_id=$3`,
      [content, id, session.coupleId],
    );
    return { ok: true };
  }

  /** 图片智能剪裁建议：用 deepseek-flash 的图像理解给出构图建议，实际裁剪在前端 Canvas。 */
  async cropSuggest(session: Session, imageUrl: string) {
    const left = await this.budgetLeft(session.coupleId);
    if (left <= 0) throw new BadRequestException('本月 AI 额度已用完');
    const res = await this.ds.chat({
      model: env.DEEPSEEK_VISION_MODEL,
      system: '你是摄影构图助手。用一句话给出这张照片的最佳裁剪建议（主体位置、保留元素、建议宽高比）。只输出建议文本。',
      user: '请给出裁剪建议。',
      images: [{ url: imageUrl }],
      maxTokens: 200,
    });
    await this.recordUsage(session, 'vision_crop_suggest', env.DEEPSEEK_VISION_MODEL, res.usage);
    return { suggestion: res.content, usage: res.usage, note: '实际裁剪由前端 Canvas 本地完成，不上传原图做像素处理' };
  }

  /** 视频生成：DeepSeek 无此能力，走适配器占位。 */
  async generateVideo(_session: Session, input: { imageUrl: string; prompt: string }) {
    const job = await this.video.submit(input);
    if (job.status === 'not_enabled') {
      return {
        enabled: false,
        message: 'DeepSeek 不提供视频生成。需另接可灵/即梦等供应商；启用前该功能不可用。',
      };
    }
    return { enabled: true, ...job };
  }

  async usage(session: Session) {
    return query(
      `SELECT kind, model, sum(tokens_in)::int AS tokens_in, sum(tokens_out)::int AS tokens_out,
              sum(cost_cny)::numeric(12,4) AS cost_cny, count(*)::int AS calls
       FROM ai_usage WHERE couple_id=$1 AND created_at >= date_trunc('month', now())
       GROUP BY kind, model ORDER BY cost_cny DESC`,
      [session.coupleId],
    );
  }
}
