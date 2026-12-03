import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { env } from '../../common/env';

/**
 * AI 视频生成适配器（占位）
 * ------------------------------------------------------------------
 * 重要边界：DeepSeek 不提供视频生成能力。此能力必须接第三方
 * （可灵 / 即梦 / 海螺等），属于重资源异步任务：
 *   - 单次 5~10 秒，分钟级耗时
 *   - 按量计费，需额度控制
 *   - 人物可能与本人不一致，仅作氛围片段
 *   - 供应商队列高峰会排队/失败，需重试与降级
 *
 * 当前 VIDEO_PROVIDER=none，接口返回 not_enabled。
 * 接入时在此实现具体供应商的「提交任务 / 查询结果」即可，业务层无需改动。
 */
@Injectable()
export class VideoProvider {
  async submit(_input: { imageUrl: string; prompt: string }): Promise<{ jobId: string; status: string }> {
    if (env.VIDEO_PROVIDER === 'none' || !env.VIDEO_API_KEY) {
      return { jobId: '', status: 'not_enabled' };
    }
    throw new ServiceUnavailableException('视频生成供应商尚未接入，请联系管理员配置 VIDEO_PROVIDER');
  }

  async query(_jobId: string): Promise<{ status: string; url?: string }> {
    return { status: 'not_enabled' };
  }
}
