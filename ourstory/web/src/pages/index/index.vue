<template>
  <view class="page bg-ambient">
    <view class="orb orb-coral orb-1"></view>
    <view class="orb orb-apricot orb-2"></view>

    <!-- 问候 -->
    <view class="head animate-in">
      <view class="eyebrow">{{ greeting }} · {{ todayStr }}</view>
      <view class="title">我们的小宇宙</view>
    </view>

    <!-- 恋爱天数主卡 -->
    <view class="days-card animate-in">
      <view class="days-deco deco-1">♥</view>
      <view class="days-deco deco-2">✦</view>
      <view class="days-top">
        <text class="days-label">已经牵手走过</text>
        <text class="days-badge">OUR STORY</text>
      </view>
      <view class="days-num">{{ days }}<text class="unit">天</text></view>
      <view class="days-sub" v-if="nextAnniversary">
        <text class="sparkle">✦</text> {{ nextAnniversary.title }}还有 {{ nextAnniversary.daysLeft }} 天
      </view>
      <view class="days-sub dim" v-else>去「我们」里添加属于你们的纪念日吧</view>
      <view class="days-footer">
        <view class="mini-stat"><text class="ms-num">{{ entries.length }}</text><text class="ms-label">篇记录</text></view>
        <view class="mini-stat"><text class="ms-num">{{ mediaCount }}</text><text class="ms-label">个瞬间</text></view>
        <view class="mini-stat"><text class="ms-num">{{ membersCount }}</text><text class="ms-label">个人</text></view>
      </view>
    </view>

    <!-- 最近瞬间 -->
    <view class="section animate-in">
      <view class="section-head">
        <view class="section-title"><text class="emoji">📷</text> 最近的瞬间</view>
        <text class="more" @tap="goDiary">全部 ›</text>
      </view>
      <scroll-view scroll-x class="photo-row" v-if="recentMedia.length">
        <view v-for="(a, i) in recentMedia" :key="a.id" class="photo" :class="'ph-' + (i % 4)">
          <text class="photo-icon">{{ a.kind === 'video' ? '▶' : '♥' }}</text>
        </view>
        <view class="photo-tail">还有更多<br />回忆 ✦</view>
      </scroll-view>
      <view class="photo-empty" v-else @tap="goEdit">
        <text class="pe-icon">🌷</text>
        <text>还没有照片，记下第一个瞬间吧</text>
      </view>
    </view>

    <!-- 日常碎片 -->
    <view class="section animate-in">
      <view class="section-head">
        <view class="section-title"><text class="emoji">📖</text> 日常碎片</view>
        <text class="more" @tap="goDiary">全部 ›</text>
      </view>

      <view v-for="e in entries.slice(0, 5)" :key="e.id" class="entry" @tap="openEntry(e.id)">
        <view class="entry-accent"></view>
        <view class="entry-head">
          <view class="entry-date">{{ formatDay(e.happened_at) }}</view>
          <view class="mood-badge">{{ moodIcon(e.mood) }} {{ e.mood || '日常' }}</view>
        </view>
        <view class="entry-title">{{ e.title || '这一天' }}</view>
        <view class="entry-text">{{ e.content }}</view>
        <view class="entry-foot">
          <text class="foot-tag" v-if="e.assets?.length">🖼 {{ e.assets.length }} 张</text>
          <text class="foot-tag" v-if="e.location">📍 {{ e.location }}</text>
        </view>
      </view>

      <view v-if="!entries.length" class="empty-card">
        <view class="empty-emoji">🌱</view>
        <view class="empty-title">故事从这里开始</view>
        <view class="empty-desc">一起记下今天的小事吧，<br />再平凡的日子也值得被收藏</view>
        <button class="primary empty-btn" @tap="goEdit">记下第一笔 ♥</button>
      </view>
    </view>

    <view class="float-btn glass" @tap="goEdit">＋</view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { onPullDownRefresh } from '@dcloudio/uni-app';
import { api, getToken } from '@/api';

const entries = ref<any[]>([]);
const profile = ref<any>(null);
const days = ref(0);
const recentMedia = ref<any[]>([]);

const greeting = computed(() => {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 11) return '早安';
  if (h < 14) return '午安';
  if (h < 18) return '下午好';
  return '晚上好';
});
const todayStr = computed(() => {
  const d = new Date();
  const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 · ${weeks[d.getDay()]}`;
});
const mediaCount = computed(() => entries.value.reduce((s, e) => s + (e.assets?.length || 0), 0));
const membersCount = computed(() => profile.value?.members?.length || 1);
const nextAnniversary = computed(() => {
  const list = profile.value?.anniversaries || [];
  if (!list.length) return null;
  const today = new Date();
  const ranked = list.map((a: any) => {
    const d = new Date(a.date);
    d.setFullYear(today.getFullYear());
    if (d < today) d.setFullYear(today.getFullYear() + 1);
    return { ...a, daysLeft: Math.ceil((d.getTime() - today.getTime()) / 86400000) };
  }).sort((x: any, y: any) => x.daysLeft - y.daysLeft);
  return ranked[0];
});

const moodMap: Record<string, string> = {
  开心: '😊', 日常: '☺️', 感动: '🥹', 吵闹: '😜', 想念: '🥺', 疲惫: '😌',
};
function moodIcon(m?: string) { return moodMap[m || ''] || '♥'; }

function formatDay(iso: string) {
  const d = new Date(iso);
  const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 · ${weeks[d.getDay()]}`;
}

async function load() {
  if (!getToken()) {
    uni.navigateTo({ url: '/pages/auth/auth' });
    return;
  }
  try {
    const [d, p] = await Promise.all([api.diary.list(), api.profiles.me()]);
    entries.value = d as any[];
    profile.value = p as any;
    const since = (p as any).couple?.relation_since;
    if (since) days.value = Math.max(0, Math.ceil((Date.now() - new Date(since).getTime()) / 86400000));
    recentMedia.value = entries.value.flatMap((e: any) => e.assets || []).slice(0, 6);
  } catch (e: any) {
    if (e.message?.includes('登录') || e.message?.includes('过期')) {
      uni.navigateTo({ url: '/pages/auth/auth' });
    } else {
      uni.showToast({ title: e.message, icon: 'none' });
    }
  }
}

onMounted(load);
onPullDownRefresh(async () => { await load(); uni.stopPullDownRefresh(); });

function goDiary() { uni.switchTab({ url: '/pages/diary/list' }); }
function goEdit() { uni.navigateTo({ url: '/pages/diary/edit' }); }
function openEntry(id: string) { uni.navigateTo({ url: `/pages/diary/detail?id=${id}` }); }
</script>

<style scoped>
.page { min-height: 100vh; padding: 26px 20px 110px; overflow: hidden; }
.orb-1 { width: 220px; height: 220px; top: -70px; right: -60px; }
.orb-2 { width: 180px; height: 180px; top: 300px; left: -90px; opacity: .3; }

.head { margin-bottom: 20px; position: relative; z-index: 1; }
.eyebrow { font-size: 12px; color: var(--brand-coral); font-weight: 600; letter-spacing: .05em; }
.title { font-size: 28px; font-weight: 800; letter-spacing: -.02em; margin-top: 4px; color: var(--ink-0); }

/* 恋爱天数卡 */
.days-card {
  position: relative; z-index: 1; overflow: hidden;
  border-radius: var(--r-card);
  padding: 24px 24px 0;
  background: linear-gradient(145deg, #F09677 0%, #E5795E 45%, #D2654B 100%);
  box-shadow: 0 18px 44px rgba(198, 93, 67, .3), inset 0 1px 0 rgba(255,255,255,.3);
  color: #fff;
}
.days-card::after {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(circle at 85% 0%, rgba(255,255,255,.25) 0%, transparent 45%);
}
.days-deco { position: absolute; opacity: .18; pointer-events: none; }
.deco-1 { font-size: 130px; right: -10px; top: -30px; transform: rotate(-12deg); }
.deco-2 { font-size: 50px; right: 100px; top: 90px; }
.days-top { display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 1; }
.days-label { font-size: 13px; opacity: .92; font-weight: 500; }
.days-badge { font-size: 9px; letter-spacing: .18em; opacity: .6; font-weight: 700; }
.days-num { position: relative; z-index: 1; font-size: 64px; font-weight: 800; line-height: 1.1; margin-top: 8px; letter-spacing: -.03em; }
.unit { font-size: 16px; font-weight: 600; margin-left: 6px; opacity: .9; }
.days-sub { position: relative; z-index: 1; font-size: 12px; opacity: .95; margin-top: 6px; }
.days-sub.dim { opacity: .7; }
.sparkle { margin-right: 4px; }
.days-footer { position: relative; z-index: 1; display: flex; margin-top: 22px; background: rgba(255,255,255,.16); border-radius: 18px 18px 0 0; padding: 14px 0; backdrop-filter: blur(10px); }
.mini-stat { flex: 1; text-align: center; display: flex; flex-direction: column; gap: 2px; border-right: 1px solid rgba(255,255,255,.2); }
.mini-stat:last-child { border-right: none; }
.ms-num { font-size: 19px; font-weight: 750; }
.ms-label { font-size: 10px; opacity: .8; }

/* 区块 */
.section { margin-top: 28px; position: relative; z-index: 1; }
.section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.section-title { font-size: 16px; font-weight: 750; color: var(--ink-0); }
.emoji { margin-right: 4px; }
.more { font-size: 12px; color: var(--brand-coral); font-weight: 600; }

/* 照片墙 */
.photo-row { white-space: nowrap; }
.photo {
  display: inline-flex; align-items: center; justify-content: center;
  width: 96px; height: 96px; border-radius: var(--r-sm); margin-right: 10px;
  border: 3px solid #fff; box-shadow: var(--card-shadow);
}
.photo-icon { font-size: 22px; color: rgba(255,255,255,.9); text-shadow: 0 2px 8px rgba(0,0,0,.1); }
.ph-0 { background: linear-gradient(135deg, #F6C6A8, #E88A6E); }
.ph-1 { background: linear-gradient(135deg, #F3C9D1, #D98A96); }
.ph-2 { background: linear-gradient(135deg, #D6E3D9, #7FA394); }
.ph-3 { background: linear-gradient(135deg, #E0D5EF, #A99BC7); }
.photo-tail { display: inline-flex; align-items: center; justify-content: center; width: 96px; height: 96px; margin-right: 10px; border-radius: var(--r-sm); background: var(--surface-warm); border: 1px dashed rgba(224,122,95,.3); color: var(--ink-2); font-size: 11px; text-align: center; line-height: 1.6; }
.photo-empty { display: flex; align-items: center; gap: 10px; padding: 20px; background: var(--surface-warm); border: 1px dashed rgba(224,122,95,.25); border-radius: var(--r-card-sm); font-size: 12px; color: var(--ink-2); }
.pe-icon { font-size: 22px; }

/* 日记卡 */
.entry { position: relative; background: var(--surface-warm); border: 1px solid var(--hairline); border-radius: var(--r-card-sm); padding: 16px 18px; margin-bottom: 12px; box-shadow: var(--card-shadow-soft); overflow: hidden; }
.entry-accent { position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: linear-gradient(180deg, var(--brand-coral), var(--brand-rose)); }
.entry-head { display: flex; justify-content: space-between; align-items: center; }
.entry-date { font-size: 11px; color: var(--ink-2); }
.mood-badge { font-size: 11px; color: var(--brand-coral-deep); background: var(--brand-coral-tint); padding: 3px 10px; border-radius: var(--r-pill); }
.entry-title { font-size: 15px; font-weight: 700; margin-top: 8px; color: var(--ink-0); }
.entry-text { font-size: 13px; color: var(--ink-1); margin-top: 5px; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.entry-foot { display: flex; gap: 8px; margin-top: 10px; }
.foot-tag { font-size: 10px; color: var(--ink-3); }

/* 空状态 */
.empty-card { text-align: center; padding: 44px 20px; background: var(--surface-warm); border: 1px solid var(--hairline); border-radius: var(--r-card); box-shadow: var(--card-shadow-soft); }
.empty-emoji { font-size: 44px; }
.empty-title { font-size: 17px; font-weight: 700; margin-top: 10px; }
.empty-desc { font-size: 12px; color: var(--ink-2); margin-top: 8px; line-height: 1.7; }
.empty-btn { width: 70%; height: 44px; line-height: 44px; font-size: 14px; margin-top: 20px; }

.float-btn { position: fixed; right: 24px; bottom: 104px; width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 30px; color: #fff; background: linear-gradient(135deg, #E88A6E, var(--brand-coral-deep)); border: 1px solid rgba(255,255,255,.4); box-shadow: 0 10px 26px rgba(198,93,67,.35); z-index: 10; }

/* 矮屏（如 320×568）悬浮 + 会压住「全部 ›」，给区块头右侧让出按钮宽度 */
@media (max-height: 620px) {
  .section-head { padding-right: 62px; }
}
</style>
