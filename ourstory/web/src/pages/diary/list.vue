<template>
  <view class="page bg-ambient">
    <view class="orb orb-rose orb-1"></view>

    <view class="head animate-in">
      <view class="eyebrow">OUR MOMENTS</view>
      <view class="title">日常碎片 <text class="title-emoji">🧩</text></view>
      <view class="sub">每一件小事，都是我们爱的证据</view>
    </view>

    <view class="filter animate-in">
      <text :class="['chip', !onlyMedia && 'on']" @tap="onlyMedia = false">♥ 全部故事</text>
      <text :class="['chip', onlyMedia && 'on']" @tap="onlyMedia = true">🖼 有照片的</text>
    </view>

    <view class="timeline animate-in">
      <view v-for="e in filtered" :key="e.id" class="entry-wrap" @tap="open(e.id)">
        <view class="dot"></view>
        <view class="entry card">
          <view class="entry-head">
            <view class="date">{{ formatDay(e.happened_at) }}</view>
            <view class="mood">{{ moodIcon(e.mood) }} {{ e.mood || '日常' }}</view>
          </view>
          <view class="entry-title">{{ e.title || '无标题的一天' }}</view>
          <view class="entry-text">{{ e.content }}</view>
          <view v-if="e.assets?.length" class="thumbs">
            <view v-for="(a, i) in e.assets.slice(0, 3)" :key="a.id" class="thumb" :class="'ph-' + (i % 4)">
              <text class="thumb-icon">{{ a.kind === 'video' ? '▶' : '' }}</text>
            </view>
            <view v-if="e.assets.length > 3" class="thumb more">+{{ e.assets.length - 3 }}</view>
          </view>
          <view class="entry-foot">
            <text v-if="e.location">📍 {{ e.location }}</text>
            <text class="read">点开看看 ›</text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="!filtered.length" class="empty-card animate-in">
      <view class="empty-emoji">📔</view>
      <view class="empty-title">{{ onlyMedia ? '还没有带照片的记录' : '这本册子还空着' }}</view>
      <view class="empty-desc">记下今天的一件小事吧</view>
    </view>

    <view class="float-btn glass" @tap="goEdit">＋</view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { api } from '@/api';

const entries = ref<any[]>([]);
const onlyMedia = ref(false);
const filtered = computed(() => onlyMedia.value ? entries.value.filter((e) => e.assets?.length) : entries.value);

const moodMap: Record<string, string> = { 开心: '😊', 日常: '☺️', 感动: '🥹', 吵闹: '😜', 想念: '🥺', 疲惫: '😌' };
function moodIcon(m?: string) { return moodMap[m || ''] || '♥'; }

function formatDay(iso: string) {
  const d = new Date(iso);
  const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 · ${weeks[d.getDay()]}`;
}
function open(id: string) { uni.navigateTo({ url: `/pages/diary/detail?id=${id}` }); }
function goEdit() { uni.navigateTo({ url: '/pages/diary/edit' }); }

onMounted(async () => {
  try { entries.value = (await api.diary.list()) as any[]; }
  catch (e: any) { uni.showToast({ title: e.message, icon: 'none' }); }
});
</script>

<style scoped>
.page { min-height: 100vh; padding: 28px 20px 110px; overflow: hidden; }
.orb-1 { width: 200px; height: 200px; top: -60px; left: -70px; opacity: .4; }

.head { margin-bottom: 20px; position: relative; z-index: 1; }
.eyebrow { font-size: 10px; letter-spacing: .2em; color: var(--brand-coral); font-weight: 700; }
.title { font-size: 28px; font-weight: 800; letter-spacing: -.02em; margin-top: 4px; }
.title-emoji { font-size: 22px; }
.sub { font-size: 12px; color: var(--ink-2); margin-top: 6px; }

.filter { display: flex; gap: 10px; margin-bottom: 24px; }
.chip { padding: 9px 18px; border-radius: var(--r-pill); font-size: 12px; background: var(--surface-warm); border: 1px solid var(--hairline); color: var(--ink-2); font-weight: 600; box-shadow: var(--card-shadow-soft); transition: all .2s ease; }
.chip.on { background: linear-gradient(135deg, #E88A6E, var(--brand-coral-deep)); color: #fff; border-color: transparent; box-shadow: 0 6px 16px rgba(198,93,67,.25); }

/* 时间线 */
.timeline { position: relative; padding-left: 26px; }
.timeline::before { content: ''; position: absolute; left: 7px; top: 8px; bottom: 8px; width: 2px; background: linear-gradient(180deg, var(--brand-coral-soft), var(--brand-rose-soft), transparent); }
.entry-wrap { position: relative; margin-bottom: 16px; }
.dot { position: absolute; left: -23px; top: 22px; width: 12px; height: 12px; border-radius: 50%; background: var(--brand-coral); border: 3px solid var(--bg-base); box-shadow: 0 0 0 2px var(--brand-coral-soft); z-index: 1; }
.entry { padding: 16px 18px; }
.entry-head { display: flex; justify-content: space-between; align-items: center; }
.date { font-size: 11px; color: var(--ink-2); }
.mood { font-size: 11px; color: var(--brand-rose); background: var(--brand-rose-soft); padding: 3px 10px; border-radius: var(--r-pill); }
.entry-title { font-size: 15px; font-weight: 700; margin-top: 8px; }
.entry-text { font-size: 13px; color: var(--ink-1); margin-top: 5px; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.thumbs { display: flex; gap: 8px; margin-top: 12px; }
.thumb { display: flex; align-items: center; justify-content: center; width: 70px; height: 70px; border-radius: 14px; box-shadow: var(--card-shadow-soft); }
.thumb-icon { font-size: 16px; color: #fff; }
.thumb.more { background: var(--brand-coral-tint); color: var(--brand-coral-deep); font-size: 14px; font-weight: 700; }
.ph-0 { background: linear-gradient(135deg, #F6C6A8, #E88A6E); }
.ph-1 { background: linear-gradient(135deg, #F3C9D1, #D98A96); }
.ph-2 { background: linear-gradient(135deg, #D6E3D9, #7FA394); }
.ph-3 { background: linear-gradient(135deg, #E0D5EF, #A99BC7); }
.entry-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 10px; color: var(--ink-3); }
.read { color: var(--brand-coral); font-weight: 600; }

.empty-card { text-align: center; padding: 60px 20px; background: var(--surface-warm); border: 1px solid var(--hairline); border-radius: var(--r-card); }
.empty-emoji { font-size: 46px; }
.empty-title { font-size: 17px; font-weight: 700; margin-top: 12px; }
.empty-desc { font-size: 12px; color: var(--ink-2); margin-top: 8px; }

.float-btn { position: fixed; right: 24px; bottom: 104px; width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 30px; color: #fff; background: linear-gradient(135deg, #E88A6E, var(--brand-coral-deep)); border: 1px solid rgba(255,255,255,.4); box-shadow: 0 10px 26px rgba(198,93,67,.35); z-index: 10; }
</style>
