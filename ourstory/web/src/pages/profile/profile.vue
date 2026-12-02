<template>
  <view class="page bg-ambient">
    <view class="orb orb-coral orb-1"></view>

    <view class="head animate-in">
      <view class="eyebrow">ABOUT US</view>
      <view class="title">我们的档案 <text class="title-emoji">💕</text></view>
      <view class="sub">只属于你们两个人的小秘密</view>
    </view>

    <!-- 两人卡片 -->
    <view class="pair animate-in">
      <view v-for="(m, i) in members" :key="m.id" class="card member" :class="'member-' + i">
        <view class="m-head">
          <view class="avatar" :class="'av-' + i">{{ m.nickname?.[0] || '♥' }}</view>
          <view class="m-names">
            <view class="m-name">{{ m.nickname }}</view>
            <view class="m-call">{{ m.call_name ? `叫我「${m.call_name}」` : '还没设置亲密称呼' }}</view>
          </view>
          <view class="m-heart">♥</view>
        </view>
        <view class="facts">
          <view class="fact"><text class="f-ico">📏</text><text class="f-v">{{ m.height_cm || '—' }} cm</text><text class="f-k">身高</text></view>
          <view class="fact"><text class="f-ico">⚖️</text><text class="f-v">{{ m.weight_kg || '—' }} kg</text><text class="f-k">体重</text></view>
          <view class="fact"><text class="f-ico">🎂</text><text class="f-v">{{ m.birthday || '—' }}</text><text class="f-k">生日</text></view>
        </view>
      </view>
      <view v-if="members.length < 2" class="invite-hint card">
        <text class="ih-icon">💌</text>
        <view>
          <view class="ih-title">还差一个人</view>
          <view class="ih-desc">把邀请码给 TA，一起住进小宇宙</view>
        </view>
      </view>
    </view>

    <!-- 关系锚点 -->
    <view class="card section-card animate-in">
      <view class="sec-title"><text class="sec-ico">⚓</text> 我们的锚点</view>
      <view class="anchor-grid">
        <view class="anchor">
          <text class="a-label">确定关系日</text>
          <text class="a-value">{{ couple?.relation_since?.slice(0, 10) || '未设置' }}</text>
        </view>
        <view class="anchor">
          <text class="a-label">第一次见面</text>
          <text class="a-value">{{ couple?.first_met_date?.slice(0, 10) || '未设置' }}</text>
        </view>
        <view class="anchor">
          <text class="a-label">相处模式</text>
          <text class="a-value">{{ couple?.long_distance ? '异地恋' : '同城厮守' }}</text>
        </view>
      </view>

      <view class="sub-title"><text class="sec-ico">🎉</text> 纪念日</view>
      <view v-for="a in anniversaries" :key="a.id" class="list-line">
        <text class="ll-icon">✦</text>
        <text class="ll-main">{{ a.title }}</text>
        <text class="ll-side">{{ a.date }} · 提前{{ a.remind_days }}天</text>
      </view>
      <view v-if="!anniversaries.length" class="muted">还没有纪念日，加上第一个吧</view>

      <view class="sub-title"><text class="sec-ico">🌱</text> 一起要做的事</view>
      <view v-for="b in bucketList" :key="b.id" class="list-line">
        <text class="ll-icon">{{ b.done ? '✅' : '⬜' }}</text>
        <text class="ll-main" :class="b.done && 'done'">{{ b.title }}</text>
      </view>
      <view v-if="!bucketList.length" class="muted">还没有共同清单</view>
    </view>

    <!-- 敏感信息 -->
    <view class="card sensitive animate-in">
      <view class="sec-title"><text class="sec-ico">🔐</text> 私密小档案</view>
      <view class="s-desc">过敏源、忌口、愿望单……只有本人能看</view>
      <view v-if="!showSensitive" class="unlock" @tap="loadSensitive">轻触解锁 ♥</view>
      <view v-else class="s-content">{{ JSON.stringify(sensitive, null, 2) }}</view>
    </view>

    <view class="privacy">🔒 私密存储 · 仅双人访问 · 永不公开</view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { api } from '@/api';

const members = ref<any[]>([]);
const couple = ref<any>(null);
const anniversaries = ref<any[]>([]);
const bucketList = ref<any[]>([]);
const sensitive = ref<any>(null);
const showSensitive = ref(false);

async function load() {
  try {
    const p = await api.profiles.me() as any;
    members.value = p.members || [];
    couple.value = p.couple || {};
    anniversaries.value = p.anniversaries || [];
    bucketList.value = p.bucketList || [];
  } catch (e: any) { uni.showToast({ title: e.message, icon: 'none' }); }
}
async function loadSensitive() {
  try { sensitive.value = await api.profiles.sensitive(); showSensitive.value = true; }
  catch (e: any) { uni.showToast({ title: e.message, icon: 'none' }); }
}
onMounted(load);
</script>

<style scoped>
.page { min-height: 100vh; padding: 28px 18px 48px; overflow: hidden; }
.orb-1 { width: 200px; height: 200px; top: -70px; left: -70px; opacity: .4; }

.head { margin-bottom: 20px; position: relative; z-index: 1; }
.eyebrow { font-size: 10px; letter-spacing: .2em; color: var(--brand-rose); font-weight: 700; }
.title { font-size: 28px; font-weight: 800; margin-top: 4px; }
.title-emoji { font-size: 21px; }
.sub { font-size: 12px; color: var(--ink-2); margin-top: 6px; }

.pair { position: relative; z-index: 1; }
.member { padding: 18px; margin-bottom: 12px; }
.member-1 { background: linear-gradient(135deg, #FFFCFA, #FDF4F6); }
.m-head { display: flex; align-items: center; gap: 12px; }
.avatar { width: 54px; height: 54px; border-radius: 18px; color: #fff; font-size: 24px; font-weight: 700; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(198,93,67,.22); }
.av-0 { background: linear-gradient(135deg, #EFAF7D, #E07A5F); }
.av-1 { background: linear-gradient(135deg, #D98A96, #A99BC7); }
.m-names { flex: 1; }
.m-name { font-size: 17px; font-weight: 750; }
.m-call { font-size: 11px; color: var(--ink-2); margin-top: 3px; }
.m-heart { font-size: 20px; color: var(--brand-coral); opacity: .7; }
.facts { display: flex; gap: 8px; margin-top: 16px; }
.fact { flex: 1; background: var(--bg-deep); border-radius: 14px; padding: 12px 6px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 3px; }
.f-ico { font-size: 15px; }
.f-v { font-size: 13px; font-weight: 700; }
.f-k { font-size: 10px; color: var(--ink-3); }

.invite-hint { display: flex; align-items: center; gap: 12px; padding: 16px; }
.ih-icon { font-size: 26px; }
.ih-title { font-size: 14px; font-weight: 700; }
.ih-desc { font-size: 11px; color: var(--ink-2); margin-top: 3px; }

.section-card { padding: 20px; margin-top: 16px; }
.sec-title { font-size: 14px; font-weight: 750; display: flex; align-items: center; gap: 6px; }
.sec-ico { font-size: 15px; }
.sub-title { font-size: 13px; font-weight: 700; margin: 20px 0 6px; display: flex; align-items: center; gap: 6px; color: var(--ink-1); }
.anchor-grid { display: flex; gap: 8px; margin-top: 14px; }
.anchor { flex: 1; background: var(--brand-coral-tint); border-radius: 14px; padding: 12px 8px; text-align: center; display: flex; flex-direction: column; gap: 5px; }
.a-label { font-size: 10px; color: var(--ink-2); }
.a-value { font-size: 12px; font-weight: 700; color: var(--brand-coral-deep); }
.list-line { display: flex; align-items: center; gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--hairline); font-size: 12px; }
.ll-icon { color: var(--brand-coral); }
.ll-main { flex: 1; color: var(--ink-1); }
.ll-main.done { text-decoration: line-through; color: var(--ink-3); }
.ll-side { font-size: 10px; color: var(--ink-3); }
.muted { font-size: 11px; color: var(--ink-3); padding: 10px 0; }

.sensitive { padding: 20px; margin-top: 16px; }
.s-desc { font-size: 11px; color: var(--ink-2); margin-top: 8px; }
.unlock { margin-top: 14px; padding: 14px; text-align: center; background: linear-gradient(135deg, var(--brand-coral-tint), var(--brand-rose-soft)); border: 1px dashed rgba(224,122,95,.3); border-radius: 14px; font-size: 13px; color: var(--brand-coral-deep); font-weight: 600; }
.s-content { font-size: 12px; color: var(--ink-1); margin-top: 12px; white-space: pre-wrap; background: var(--bg-deep); padding: 14px; border-radius: 14px; line-height: 1.7; }

.privacy { text-align: center; font-size: 11px; color: var(--ink-3); margin-top: 26px; }
</style>
