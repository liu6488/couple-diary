<template>
  <view class="page bg-ambient">
    <!-- 顶部氛围光斑 -->
    <view class="orb orb-coral orb-1"></view>
    <view class="orb orb-rose orb-2"></view>
    <view class="orb orb-apricot orb-3"></view>

    <view class="hero animate-in">
      <view class="heart-wrap">
        <view class="heart-glow"></view>
        <view class="heart">♥</view>
        <view class="heart-mini">♥</view>
      </view>
      <view class="title">二人世界</view>
      <view class="subtitle">把日子过成只属于你们的故事</view>
    </view>

    <view class="card glass panel animate-in">
      <view class="seg">
        <text :class="['seg-item', mode === 'login' && 'on']" @tap="switchMode('login')">回来</text>
        <text :class="['seg-item', mode === 'register' && 'on']" @tap="switchMode('register')">开始</text>
        <text :class="['seg-item', mode === 'join' && 'on']" @tap="switchMode('join')">加入</text>
      </view>

      <view class="mode-desc">{{ modeDesc }}</view>

      <view v-if="inviteFrom" class="invite-banner">
        <text class="ib-icon">💌</text>
        <view class="ib-body">
          <view class="ib-title">{{ inviteFrom }} 邀请你住进 TA 的小宇宙</view>
          <view class="ib-desc">{{ inviteFull ? '这里已经住满两个人啦' : inviteSince ? `相守自 ${inviteSince} · 点「加入」成为第二个主人` : '点「加入」成为第二个主人' }}</view>
        </view>
      </view>

      <view v-if="mode === 'register'" class="field">
        <text class="label">你的昵称</text>
        <view class="input-wrap">
          <text class="input-icon">✿</text>
          <input v-model="form.nickname" class="input" placeholder="想让 TA 怎么称呼你" placeholder-class="ph" />
        </view>
      </view>
      <view v-if="mode === 'join'" class="field">
        <text class="label">邀请码</text>
        <view class="input-wrap">
          <text class="input-icon">✦</text>
          <input v-model="form.inviteCode" class="input" placeholder="TA 给你的那串密码" placeholder-class="ph" />
        </view>
      </view>

      <view v-if="mode !== 'register'" class="field">
        <text class="label">昵称</text>
        <view class="input-wrap">
          <text class="input-icon">◕</text>
          <input v-model="form.nickname" class="input" placeholder="你的昵称" placeholder-class="ph" />
        </view>
      </view>
      <view class="field">
        <text class="label">密码</text>
        <view class="input-wrap">
          <text class="input-icon">✳</text>
          <input v-model="form.password" class="input" password placeholder="至少 6 位" placeholder-class="ph" />
        </view>
      </view>

      <button class="primary submit" :loading="loading" @tap="submit">{{ modeText }}</button>
      <view v-if="error" class="error">{{ error }}</view>

      <view v-if="inviteCode" class="invite">
        <view class="invite-title">✦ 你们的小宇宙建好了</view>
        <view class="invite-desc">把邀请链接发给 TA，点开就能加入：</view>
        <!-- #ifdef H5 -->
        <view class="ic-link" @tap="copyLink">
          <text class="ic-link-url">{{ inviteLink }}</text>
          <text class="ic-copy">复制</text>
        </view>
        <!-- #endif -->
        <!-- #ifdef MP-WEIXIN -->
        <button class="share-cta" open-type="share">转发给微信好友</button>
        <!-- #endif -->
        <!-- #ifdef MP-TOUTIAO -->
        <button class="share-cta" open-type="share">转发给抖音好友</button>
        <!-- #endif -->
      <!-- #ifdef H5 -->
      <view class="share-cta" @tap="shareLink">分享邀请链接给 TA</view>
      <!-- #endif -->
      <view class="code" @tap="copy">{{ inviteCode }}</view>
        <view class="copy-hint">或复制邀请码</view>
      </view>
    </view>

    <view class="footer">
      <text class="lock">🔒</text>
      <text>仅双人可见 · 私密存储 · 永不公开</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app';
import { api, setToken } from '@/api';
import {
  buildH5InviteLink,
  buildMiniInvitePath,
  copyText,
  enableMiniShareMenu,
  readInviteFromH5,
  shareH5Invite,
  SHARE_COVER,
  SHARE_DESC,
  SHARE_TITLE,
} from '@/utils/invite';

const mode = ref<'login' | 'register' | 'join'>('login');
const form = ref({ nickname: '', password: '', inviteCode: '' });
const loading = ref(false);
const error = ref('');
const inviteCode = ref('');
const shareCode = ref('');
const inviteFrom = ref('');
const inviteSince = ref('');
const inviteFull = ref(false);
const inviteLink = computed(() => (shareCode.value ? buildH5InviteLink(shareCode.value) : ''));

/** 从微信/抖音小程序转发卡片进入：onLoad 拿到 invite；H5 从 URL hash/query 拿。 */
onLoad((options: any) => {
  const code = options?.invite || readInviteFromH5();
  if (code) applyInvite(code);
});

onShareAppMessage(() => ({
  title: inviteFrom.value ? `${inviteFrom.value}邀请你加入我们的小宇宙 ♥` : SHARE_TITLE,
  path: shareCode.value ? buildMiniInvitePath(shareCode.value) : '/pages/auth/auth',
  imageUrl: SHARE_COVER,
  desc: SHARE_DESC,
}));

function applyInvite(code: string) {
  form.value.inviteCode = code;
  shareCode.value = code;
  mode.value = 'join';
  error.value = '';
  api.auth.inviteInfo(code).then((info: any) => {
    inviteFrom.value = info.from;
    inviteSince.value = info.relationSince || '';
    inviteFull.value = !!info.full;
  }).catch(() => {
    error.value = '邀请码无效或已过期';
  });
}

const modeText = computed(() => ({ login: '回到我们身边', register: '创建我们的小宇宙', join: '加入 TA 的小宇宙' }[mode.value]));
const modeDesc = computed(() => ({
  login: '欢迎回来，继续记录我们的日常',
  register: '从今天起，这里只属于我们两个人',
  join: '输入邀请码，住进 TA 已经准备好的家',
}[mode.value]));

function switchMode(m: 'login' | 'register' | 'join') {
  mode.value = m;
  error.value = '';
  form.value = { nickname: '', password: '', inviteCode: '' };
}

async function submit() {
  error.value = '';
  if (!form.value.nickname.trim()) { error.value = '请填写昵称'; return; }
  if (form.value.password.length < 6) { error.value = '密码至少 6 位'; return; }
  if (mode.value === 'join' && !form.value.inviteCode.trim()) { error.value = '请填写邀请码'; return; }
  loading.value = true;
  try {
    let res: any;
    if (mode.value === 'register') {
      res = await api.auth.register({ nickname: form.value.nickname, password: form.value.password });
      inviteCode.value = res.inviteCode;
      shareCode.value = res.inviteCode;
      setToken(res.token);
      uni.showToast({ title: '小宇宙已创建 ♥', icon: 'success' });
      // 创建后停留展示邀请码，让对方加入
      return;
    } else if (mode.value === 'join') {
      res = await api.auth.join(form.value);
    } else {
      res = await api.auth.login({ nickname: form.value.nickname, password: form.value.password });
    }
    setToken(res.token);
    uni.showToast({ title: '欢迎回来 ♥', icon: 'success' });
    setTimeout(() => uni.switchTab({ url: '/pages/index/index' }), 600);
  } catch (e: any) {
    error.value = e.message || '出了点问题，再试一次';
  } finally {
    loading.value = false;
  }
}

function copy() {
  copyText(inviteCode.value).then((ok) =>
    uni.showToast({ title: ok ? '已复制，发给 TA 吧' : '复制失败，请长按选择', icon: 'none' }),
  );
}

async function copyLink() {
  const ok = await copyText(inviteLink.value);
  uni.showToast({ title: ok ? '链接已复制，发给 TA 吧' : '复制失败，请长按链接', icon: 'none' });
}

async function shareLink() {
  const r = await shareH5Invite(shareCode.value);
  uni.showToast({
    title: r === 'system' ? '分享面板已打开' : r === 'copied' ? '链接已复制，发给 TA 吧' : '分享失败，请点链接复制',
    icon: 'none',
  });
}

onMounted(() => {
  enableMiniShareMenu();
  // H5 某些场景 onLoad 拿不到 hash query（例如站内跳转），兜底再读一次
  if (!shareCode.value) {
    const code = readInviteFromH5();
    if (code) applyInvite(code);
  }
});
</script>

<style scoped>
.page { width: 100vw; min-height: 100vh; padding: 96px 26px 48px; overflow: hidden; box-sizing: border-box; }
.panel { width: 100%; }
.orb-1 { width: 240px; height: 240px; top: -60px; left: -70px; }
.orb-2 { width: 200px; height: 200px; top: 60px; right: -80px; }
.orb-3 { width: 180px; height: 180px; top: 220px; left: -60px; opacity: .35; }

.hero { text-align: center; margin-bottom: 30px; position: relative; z-index: 2; }
.heart-wrap { position: relative; width: 88px; height: 88px; margin: 0 auto 14px; display: flex; align-items: center; justify-content: center; }
.heart-glow { position: absolute; inset: -14px; border-radius: 50%; background: radial-gradient(circle, rgba(224,122,95,.28) 0%, transparent 70%); animation: breathe 3.6s ease-in-out infinite; }
.heart { position: relative; font-size: 52px; color: var(--brand-coral); text-shadow: 0 6px 18px rgba(198,93,67,.28); animation: breathe 3.6s ease-in-out infinite; }
.heart-mini { position: absolute; font-size: 22px; color: var(--brand-rose); right: 2px; top: 4px; text-shadow: 0 3px 10px rgba(217,138,150,.4); }
.title { font-size: 34px; font-weight: 800; letter-spacing: .02em; color: var(--ink-0); }
.subtitle { font-size: 13px; color: var(--ink-2); margin-top: 8px; letter-spacing: .04em; }

.panel { padding: 24px 22px 26px; border-radius: var(--r-card); position: relative; z-index: 2; }
.seg { display: flex; background: rgba(224,122,95,.08); border-radius: var(--r-pill); padding: 4px; margin-bottom: 12px; }
.seg-item { flex: 1; text-align: center; font-size: 13px; padding: 9px 0; border-radius: var(--r-pill); color: var(--ink-2); transition: all .2s ease; }
.seg-item.on { background: #fff; color: var(--brand-coral-deep); font-weight: 700; box-shadow: 0 2px 10px rgba(120,78,60,.1); }
.mode-desc { font-size: 11px; color: var(--ink-2); text-align: center; margin: 4px 0 12px; }

.invite-banner { display: flex; align-items: center; gap: 10px; padding: 12px; margin-bottom: 16px; border-radius: 16px; background: linear-gradient(135deg, var(--brand-coral-tint), var(--brand-rose-soft)); border: 1px solid rgba(224,122,95,.14); }
.ib-icon { font-size: 22px; }
.ib-body { flex: 1; min-width: 0; }
.ib-title { font-size: 12px; font-weight: 700; color: var(--brand-coral-deep); }
.ib-desc { font-size: 10px; color: var(--ink-2); margin-top: 4px; }

.field { margin-bottom: 14px; }
.label { display: block; font-size: 11px; color: var(--ink-2); margin-bottom: 7px; font-weight: 600; letter-spacing: .03em; }
.input-wrap { display: flex; align-items: center; background: rgba(255,255,255,.75); border: 1px solid var(--hairline); border-radius: var(--r-sm); padding: 0 14px; height: 46px; transition: border-color .2s ease, box-shadow .2s ease; }
.input-wrap:focus-within { border-color: rgba(224,122,95,.5); box-shadow: 0 0 0 3px rgba(224,122,95,.08); }
.input-icon { font-size: 15px; color: var(--brand-coral); margin-right: 10px; }
.input { flex: 1; height: 100%; font-size: 14px; color: var(--ink-0); background: transparent; border: none; }
.ph { color: var(--ink-3); }

.submit { width: 100%; height: 48px; line-height: 48px; font-size: 15px; margin-top: 8px; }
.error { color: var(--danger); font-size: 12px; margin-top: 12px; text-align: center; }

.invite { margin-top: 20px; padding: 18px; background: var(--brand-coral-tint); border: 1px solid rgba(224,122,95,.14); border-radius: var(--r-card-sm); text-align: center; }
.invite-title { font-size: 14px; font-weight: 700; color: var(--brand-coral-deep); }
.invite-desc { font-size: 12px; color: var(--ink-2); margin-top: 6px; }
.ic-link { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 10px 12px; background: #fff; border: 1px solid rgba(224,122,95,.22); border-radius: 12px; }
.ic-link-url { flex: 1; min-width: 0; font-size: 10px; color: var(--ink-1); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ic-copy { font-size: 11px; color: var(--brand-coral-deep); font-weight: 700; flex-shrink: 0; }
.share-cta { width: 100%; height: 40px; line-height: 40px; margin-top: 10px; padding: 0 12px; border: none; border-radius: 12px; background: linear-gradient(135deg, #E88A6E, var(--brand-coral-deep)); color: #fff; font-size: 13px; font-weight: 700; text-align: center; }
.share-cta::after { border: none; }
.code { display: inline-block; margin-top: 12px; font-size: 22px; font-weight: 800; letter-spacing: .08em; color: var(--brand-coral-deep); background: #fff; padding: 10px 20px; border-radius: 14px; border: 1px dashed rgba(224,122,95,.4); }
.copy-hint { font-size: 10px; color: var(--ink-3); margin-top: 8px; }

.footer { text-align: center; font-size: 11px; color: var(--ink-3); margin-top: 30px; position: relative; z-index: 2; }
.lock { margin-right: 4px; }
</style>
