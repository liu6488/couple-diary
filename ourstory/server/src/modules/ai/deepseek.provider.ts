import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { env, aiConfigured } from '../../common/env';

/**
 * DeepSeek 网关（OpenAI 兼容）
 * ------------------------------------------------------------------
 * 2026-11 核实：
 * - 当前模型名 deepseek-flash（V4.1-Flash，1M 上下文，原生图像理解）
 *   与 deepseek-v4-pro（旗舰推理，纯文本）。旧名 deepseek-chat /
 *   deepseek-reasoner 已退役，不要使用。
 * - 按量计费，人民币/百万 tokens（空闲时段）：
 *     flash 输入缓存未命中 ¥1、缓存命中 ¥0.02、输出 ¥4
 *     pro   输入缓存未命中 ¥4.5、缓存命中 ¥0.15、输出 ¥13.5
 *   高峰时段（北京时间工作日 9:00-12:00、14:00-18:00）价格翻倍，
 *   周末与法定节假日全天按空闲。这里仅按工作日时钟判断，节假日需在部署时补充日历。
 * - DeepSeek 没有视频生成 API；视频生成走 video.provider.ts 适配器。
 */

export interface Usage {
  tokensIn: number;
  tokensOut: number;
  cacheHitIn: number;
  peak: boolean;
  costCny: number;
}

const PRICE = {
  'deepseek-flash': { in: 1, cache: 0.02, out: 4 },
  'deepseek-v4-pro': { in: 4.5, cache: 0.15, out: 13.5 },
};

@Injectable()
export class DeepSeekProvider {
  private readonly log = new Logger('DeepSeek');

  isPeakHour(now = new Date()): boolean {
    const bj = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Shanghai' }));
    const day = bj.getDay();
    if (day === 0 || day === 6) return false;
    const h = bj.getHours();
    return (h >= 9 && h < 12) || (h >= 14 && h < 18);
  }

  calcCost(model: string, u: { tokensIn: number; tokensOut: number; cacheHitIn: number }): Usage {
    const p = PRICE[model as keyof typeof PRICE] || PRICE['deepseek-flash'];
    const peak = this.isPeakHour();
    const mult = peak ? 2 : 1;
    const miss = Math.max(0, u.tokensIn - u.cacheHitIn);
    const base = ((miss * p.in + u.cacheHitIn * p.cache + u.tokensOut * p.out) / 1_000_000) * mult;
    return {
      ...u,
      peak,
      costCny: Math.round(base * 1_000_000) / 1_000_000,
    };
  }

  /** OpenAI 兼容 chat/completions；未配置密钥时返回 mock，保证本地可跑。 */
  async chat(opts: {
    model?: string;
    system: string;
    user: string;
    images?: { url: string }[];
    json?: boolean;
    maxTokens?: number;
  }): Promise<{ content: string; usage: Usage; mocked: boolean }> {
    const model = opts.model || env.DEEPSEEK_TEXT_MODEL;
    if (!aiConfigured) {
      this.log.warn('DEEPSEEK_API_KEY 未配置 → 使用 mock 响应（本地联调用）');
      return {
        content: opts.json ? '{"title":"我们的故事","body":"（mock）这是本地联调生成的回忆录草稿。配置 DEEPSEEK_API_KEY 后为真实内容。"}' : '（mock）本地联调响应',
        usage: this.calcCost(model, { tokensIn: 0, tokensOut: 0, cacheHitIn: 0 }),
        mocked: true,
      };
    }

    const content: any[] = [{ type: 'text', text: opts.user }];
    for (const img of opts.images || []) {
      content.push({ type: 'image_url', image_url: { url: img.url } });
    }

    const res = await fetch(`${env.DEEPSEEK_BASE_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: opts.system },
          { role: 'user', content },
        ],
        ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
        max_tokens: opts.maxTokens || 2000,
      }),
    });
    if (!res.ok) {
      // 上游原始错误体只进服务端日志，不回传前端（避免泄漏密钥/上游细节）
      this.log.warn(`DeepSeek ${res.status}: ${(await res.text()).slice(0, 300)}`);
      throw new ServiceUnavailableException('AI 服务暂时不可用，请稍后再试');
    }
    const data: any = await res.json();
    const u = data.usage || {};
    const usage = this.calcCost(model, {
      tokensIn: u.prompt_tokens || 0,
      tokensOut: u.completion_tokens || 0,
      cacheHitIn: u.prompt_cache_hit_tokens || 0,
    });
    return { content: data.choices?.[0]?.message?.content || '', usage, mocked: false };
  }
}
