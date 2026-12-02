<template>
  <view class="page bg-ambient">
    <view class="orb orb-lilac orb-1"></view>

    <view class="head animate-in">
      <view class="eyebrow">OUR MEMORY BOOK</view>
      <view class="title">回忆录 <text class="title-emoji">📖</text></view>
      <view class="sub">把散落的日常，串成只属于你们的故事</view>
    </view>

    <!-- 生成卡片 -->
    <view class="card gen-card animate-in">
      <view class="gen-head">
        <view class="gen-icon">✦</view>
        <view>
          <view class="gen-title">写一段我们的故事</view>
          <view class="gen-sub">选个时间段，把回忆交给时光</view>
        </view>
      </view>
      <view class="row">
        <view class="field">
          <text class="label">从</text>
          <DatePicker v-model="from" class="date-field" placeholder="选择开始日期" :end="today" />
        </view>
        <view class="dash">→</view>
        <view class="field">
          <text class="label">到</text>
          <DatePicker v-model="to" class="date-field" placeholder="选择结束日期" :end="today" />
        </view>
      </view>
      <button class="primary gen-btn" :loading="loading" @tap="generate">✦ 生成我们的故事</button>
      <view class="cost-hint">本月已用 ¥{{ used.toFixed(4) }} · 由 DeepSeek 润色</view>
    </view>

    <!-- 生成结果 -->
    <view v-if="current" class="card result animate-in">
      <view class="result-head">
        <view class="result-title">📖 {{ current.title }}</view>
        <view class="draft" v-if="current.status === 'draft'">草稿</view>
      </view>
      <view class="result-line"></view>
      <view class="markdown">{{ current.content_md }}</view>
      <button class="save" @tap="save">收藏这一篇 ♥</button>
    </view>

    <!-- 历史 -->
    <view class="section animate-in" v-if="list.length">
      <view class="section-title">写过的故事</view>
      <view v-for="m in list" :key="m.id" class="history card" @tap="open(m.id)">
        <view class="h-icon">📕</view>
        <view class="h-body">
          <view class="h-title">{{ m.title }}</view>
          <view class="h-meta">{{ m.period_start }} 至 {{ m.period_end }} · {{ m.status === 'saved' ? '已收藏' : '草稿' }}</view>
        </view>
        <text class="h-arrow">›</text>
      </view>
    </view>

    <view v-if="!list.length && !current" class="empty-card animate-in">
      <view class="empty-emoji">💌</view>
      <view class="empty-title">还没有故事</view>
      <view class="empty-desc">选个时间段，<br />让这些平凡的日子变成一封信</view>
    </view>

    <view class="notice">
      <text class="notice-icon">🔐</text>
      <text>回忆录由第三方 AI 润色，仅上传必要文字、不传照片原件；生成后你随时可以修改。</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { api } from '@/api';
import DatePicker from '@/components/DatePicker.vue';
import { todayISODate } from '@/utils/date';

const today = todayISODate();
const from = ref('');
const to = ref('');
const loading = ref(false);
const list = ref<any[]>([]);
const current = ref<any>(null);
const used = ref(0);

async function load() {
  try {
    const [l, u] = await Promise.all([api.ai.memoirs(), api.ai.usage()]);
    list.value = l as any[];
    used.value = (u as any[]).reduce((s, x) => s + Number(x.cost_cny), 0);
  } catch (e: any) { uni.showToast({ title: e.message, icon: 'none' }); }
}

async function generate() {
  if (!from.value || !to.value) { uni.showToast({ title: '请选好起止日期', icon: 'none' }); return; }
  loading.value = true;
  try {
    current.value = await api.ai.memoir(from.value, to.value);
    await load();
  } catch (e: any) { uni.showToast({ title: e.message, icon: 'none' }); }
  finally { loading.value = false; }
}

async function open(id: string) {
  try { current.value = await api.ai.memoirDetail(id); }
  catch (e: any) { uni.showToast({ title: e.message, icon: 'none' }); }
  uni.pageScrollTo({ scrollTop: 0, duration: 300 });
}

async function save() {
  if (!current.value) return;
  try {
    await api.ai.saveMemoir(current.value.id, current.value.content_md);
    uni.showToast({ title: '已收藏 ♥', icon: 'success' });
    await load();
  } catch (e: any) { uni.showToast({ title: e.message, icon: 'none' }); }
}

onMounted(load);
</script>

<style scoped>
.page { min-height: 100vh; padding: 28px 18px 48px; overflow: hidden; }
.orb-1 { width: 220px; height: 220px; top: -80px; right: -60px; opacity: .35; }

.head { margin-bottom: 20px; position: relative; z-index: 1; }
.eyebrow { font-size: 10px; letter-spacing: .2em; color: var(--brand-lilac); font-weight: 700; }
.title { font-size: 28px; font-weight: 800; margin-top: 4px; }
.title-emoji { font-size: 22px; }
.sub { font-size: 12px; color: var(--ink-2); margin-top: 6px; }

.gen-card { padding: 22px; position: relative; z-index: 1; }
.gen-head { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.gen-icon { width: 44px; height: 44px; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 22px; color: #fff; background: linear-gradient(135deg, var(--brand-lilac), var(--brand-rose)); box-shadow: 0 6px 16px rgba(169,155,199,.3); }
.gen-title { font-size: 15px; font-weight: 700; }
.gen-sub { font-size: 11px; color: var(--ink-2); margin-top: 3px; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.field { flex: 1; }
.label { display: block; font-size: 11px; color: var(--ink-2); margin-bottom: 6px; font-weight: 600; }
.input { width: 100%; height: 42px; background: var(--bg-deep); border: 1px solid transparent; border-radius: 12px; padding: 0 12px; font-size: 13px; box-sizing: border-box; }
.date-field { --dp-height: 42px; --dp-bg: var(--bg-deep); --dp-border: transparent; --dp-radius: 12px; }
.ph { color: var(--ink-3); }
.dash { color: var(--ink-3); padding-bottom: 12px; font-size: 14px; }
.gen-btn { width: 100%; height: 46px; line-height: 46px; font-size: 14px; margin-top: 18px; }
.cost-hint { text-align: center; font-size: 10px; color: var(--ink-3); margin-top: 12px; }

.result { padding: 22px; margin-top: 18px; }
.result-head { display: flex; justify-content: space-between; align-items: center; }
.result-title { font-size: 16px; font-weight: 750; }
.draft { font-size: 10px; color: var(--warning); background: rgba(208,147,63,.12); padding: 3px 10px; border-radius: var(--r-pill); }
.result-line { width: 36px; height: 3px; border-radius: 3px; background: var(--brand-lilac); margin: 12px 0 16px; }
.markdown { font-size: 14px; line-height: 2; color: var(--ink-1); white-space: pre-wrap; }
.save { width: 100%; height: 44px; line-height: 44px; margin-top: 20px; background: linear-gradient(135deg, var(--brand-rose), var(--brand-coral)); color: #fff; border: none; border-radius: var(--r-pill); font-size: 14px; font-weight: 700; }

.section { margin-top: 26px; position: relative; z-index: 1; }
.section-title { font-size: 15px; font-weight: 750; margin-bottom: 12px; }
.history { display: flex; align-items: center; gap: 12px; padding: 14px 16px; margin-bottom: 10px; }
.h-icon { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 20px; background: var(--brand-apricot-soft); }
.h-body { flex: 1; }
.h-title { font-size: 14px; font-weight: 700; }
.h-meta { font-size: 10px; color: var(--ink-3); margin-top: 4px; }
.h-arrow { font-size: 20px; color: var(--ink-3); }

.empty-card { text-align: center; padding: 48px 20px; background: var(--surface-warm); border: 1px solid var(--hairline); border-radius: var(--r-card); }
.empty-emoji { font-size: 44px; }
.empty-title { font-size: 16px; font-weight: 700; margin-top: 10px; }
.empty-desc { font-size: 12px; color: var(--ink-2); margin-top: 8px; line-height: 1.7; }

.notice { display: flex; gap: 8px; margin-top: 24px; font-size: 10px; color: var(--ink-2); background: var(--brand-sage-soft); padding: 14px; border-radius: var(--r-card-sm); line-height: 1.7; position: relative; z-index: 1; }
.notice-icon { flex-shrink: 0; }
</style>
