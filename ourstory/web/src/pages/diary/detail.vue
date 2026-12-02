<template>
  <view class="page bg-ambient">
    <view class="orb orb-rose orb-1"></view>

    <view v-if="entry" class="detail animate-in">
      <view class="card paper">
        <view class="paper-top">
          <view class="date-badge">
            <text class="d-day">{{ dayNum }}</text>
            <text class="d-month">{{ monthLabel }}</text>
          </view>
          <view class="paper-meta">
            <view class="mood">{{ moodIcon(entry.mood) }} {{ entry.mood || '日常' }}</view>
            <view class="weekday">{{ weekday }}</view>
          </view>
        </view>

        <view class="title">{{ entry.title || '那一天' }}</view>
        <view class="title-line"></view>
        <view class="content">{{ entry.content }}</view>
        <view v-if="entry.location" class="loc">📍 {{ entry.location }}</view>

        <view v-for="a in entry.assets" :key="a.id" class="asset">
          <image v-if="a.kind === 'image'" :src="assetUrl(a.object_key)" mode="widthFix" class="img" />
          <video v-else :src="assetUrl(a.object_key)" class="vid" controls playsinline object-fit="contain"></video>
        </view>
      </view>

      <button class="delete-btn" @tap="remove">删除这一天</button>
      <view class="privacy-note">🔒 只属于你们两个人的回忆</view>
    </view>

    <view v-else class="loading-note">正在翻开那一天…</view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { api, BASE_URL, getToken } from '@/api';

const id = ref('');
const entry = ref<any>(null);
const moodMap: Record<string, string> = { 开心: '😊', 日常: '☺️', 感动: '🥹', 吵闹: '😜', 想念: '🥺', 疲惫: '😌' };
function moodIcon(m?: string) { return moodMap[m || ''] || '♥'; }

const dayNum = computed(() => entry.value ? new Date(entry.value.happened_at).getDate() : '');
const monthLabel = computed(() => entry.value ? `${new Date(entry.value.happened_at).getFullYear()}年${new Date(entry.value.happened_at).getMonth() + 1}月` : '');
const weekday = computed(() => {
  if (!entry.value) return '';
  const weeks = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return weeks[new Date(entry.value.happened_at).getDay()];
});

function assetUrl(key: string) {
  // <image>/<video> 无法带 Authorization 头，用 query token 让后端鉴权
  const token = getToken();
  return `${BASE_URL}/storage/object?key=${encodeURIComponent(key)}&token=${encodeURIComponent(token)}`;
}
async function remove() {
  const ok = await new Promise<boolean>((resolve) => uni.showModal({ title: '确认删除', content: '删除后这份回忆就找不回来了', success: (r) => resolve(r.confirm) }));
  if (!ok) return;
  await api.diary.remove(id.value);
  uni.navigateBack();
}
onMounted(async () => {
  const pages = getCurrentPages();
  id.value = (pages[pages.length - 1] as any).options?.id || '';
  try { entry.value = await api.diary.get(id.value); }
  catch (e: any) { uni.showToast({ title: e.message, icon: 'none' }); }
});
</script>

<style scoped>
.page { min-height: 100vh; padding: 24px 18px 60px; overflow: hidden; }
.orb-1 { width: 220px; height: 220px; top: -80px; right: -70px; opacity: .35; }

.detail { position: relative; z-index: 1; }
.paper { padding: 26px 24px 30px; position: relative; overflow: hidden; }
.paper::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: linear-gradient(180deg, var(--brand-coral), var(--brand-rose), var(--brand-lilac)); }
.paper-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.date-badge { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 62px; height: 62px; border-radius: 18px; background: var(--brand-coral-tint); border: 1px solid rgba(224,122,95,.15); }
.d-day { font-size: 30px; font-weight: 800; line-height: 1; color: var(--brand-coral-deep); }
.d-month { font-size: 10px; color: var(--ink-2); margin-top: 4px; }
.paper-meta { text-align: right; }
.mood { display: inline-block; font-size: 12px; color: var(--brand-rose); background: var(--brand-rose-soft); padding: 5px 12px; border-radius: var(--r-pill); }
.weekday { font-size: 11px; color: var(--ink-3); margin-top: 6px; }

.title { font-size: 24px; font-weight: 800; letter-spacing: -.01em; }
.title-line { width: 40px; height: 3px; border-radius: 3px; background: var(--brand-coral); margin: 12px 0 18px; }
.content { font-size: 15px; color: var(--ink-1); line-height: 2; white-space: pre-wrap; }
.loc { font-size: 12px; color: var(--ink-2); margin-top: 16px; background: var(--bg-deep); display: inline-block; padding: 6px 12px; border-radius: var(--r-pill); }

.asset { margin-top: 16px; }
.img { width: 100%; border-radius: var(--r-sm); box-shadow: var(--card-shadow-soft); }
.vid { width: 100%; border-radius: var(--r-sm); background: #2a2422; }

.delete-btn { margin-top: 24px; width: 100%; height: 44px; background: transparent; color: var(--danger); border: 1px solid rgba(208,101,91,.35); border-radius: var(--r-pill); font-size: 13px; }
.privacy-note { text-align: center; font-size: 11px; color: var(--ink-3); margin-top: 18px; }
.loading-note { text-align: center; color: var(--ink-2); padding: 80px 0; font-size: 13px; }
</style>
