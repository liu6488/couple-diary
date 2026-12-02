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

      <view class="field">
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
        <view class="invite-desc">把这串邀请码给 TA，一起住进来：</view>
        <view class="code" @tap="copy">{{ inviteCode }}</view>
        <view class="copy-hint">点击复制</view>
      </view>
    </view>

    <view class="footer">
      <text class="lock">🔒</text>
      <text>仅双人可见 · 私密存储 · 永不公开</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { api, setToken } from '@/api';

const mode = ref<'login' | 'register' | 'join'>('login');
const form = ref({ nickname: '', password: '', inviteCode: '' });
const loading = ref(false);
const error = ref('');
const inviteCode = ref('');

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
  uni.setClipboardData({ data: inviteCode.value, success: () => uni.showToast({ title: '已复制，发给 TA 吧', icon: 'success' }) });
}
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
.mode-desc { font-size: 11px; color: var(--ink-2); text-align: center; margin: 4px 0 18px; }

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
.code { display: inline-block; margin-top: 12px; font-size: 22px; font-weight: 800; letter-spacing: .08em; color: var(--brand-coral-deep); background: #fff; padding: 10px 20px; border-radius: 14px; border: 1px dashed rgba(224,122,95,.4); }
.copy-hint { font-size: 10px; color: var(--ink-3); margin-top: 8px; }

.footer { text-align: center; font-size: 11px; color: var(--ink-3); margin-top: 30px; position: relative; z-index: 2; }
.lock { margin-right: 4px; }
</style>
