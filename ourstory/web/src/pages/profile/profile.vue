<template>
  <view class="page bg-ambient">
    <view class="orb orb-coral orb-1"></view>

    <view class="head animate-in">
      <view class="eyebrow">ABOUT US</view>
      <view class="title">我们的档案 <text class="title-emoji">💕</text></view>
      <view class="sub">只属于你们两个人的小秘密</view>
    </view>

    <!-- 邀请卡：仅关系空间未满两人时展示；满员后不再露出链接/按钮/邀请码 -->
    <view v-if="members.length < 2" class="card invite-card animate-in">
      <view class="ic-top">
        <text class="ic-icon">💌</text>
        <view class="ic-titles">
          <view class="ic-title">邀请 TA 入住</view>
          <view class="ic-desc">把链接发给另一半，点开就能加入</view>
        </view>
      </view>

      <!-- #ifdef H5 -->
      <view class="ic-link" @tap="copyLink">
        <text class="ic-link-url">{{ inviteLink || '链接生成中…' }}</text>
        <text class="ic-copy">复制</text>
      </view>
      <!-- #endif -->

      <!-- 小程序：点击即唤起平台原生的好友选择列表（微信/抖音不允许代码主动分享，必须由用户点击触发） -->
      <!-- #ifdef MP-WEIXIN -->
      <button class="share-cta" open-type="share">转发给微信好友</button>
      <!-- #endif -->
      <!-- #ifdef MP-TOUTIAO -->
      <button class="share-cta" open-type="share">转发给抖音好友</button>
      <!-- #endif -->
      <!-- 支付宝小程序沿用页面右上角转发；H5 走系统分享或复制链接 -->
      <!-- #ifdef H5 -->
      <view class="share-cta" @tap="shareLink">分享邀请链接给 TA</view>
      <!-- #endif -->

      <view class="ic-code-row" @tap="copyInvite">
        <text class="ic-code-code">或复制邀请码：{{ inviteCode || '—' }}</text>
        <text class="ic-copy">📋</text>
      </view>
      <view class="ic-hint">对方点开链接会自动进入「加入」，填昵称和密码即可</view>
    </view>
    <view v-else class="full-tip animate-in">♥ 这里已经住满两个人啦，只属于我们</view>

    <!-- 两人卡片 -->
    <view class="pair animate-in">
      <view v-for="(m, i) in members" :key="m.id" class="card member" :class="'member-' + i">
        <view class="m-head">
          <view class="avatar" :class="'av-' + i">{{ m.nickname?.[0] || '♥' }}</view>
          <view class="m-names">
            <view class="m-name"><text class="m-nick">{{ m.nickname }}</text><text v-if="m.id === me" class="me-tag">我</text></view>
            <view class="m-call">{{ m.call_name ? `叫我「${m.call_name}」` : '还没设置亲密称呼' }}</view>
          </view>
          <view v-if="m.id === me" class="edit-btn" @tap="toggleMemberEdit">✎</view>
          <view v-else class="m-heart">♥</view>
        </view>
        <view class="facts">
          <view class="fact"><text class="f-ico">📏</text><text class="f-v">{{ m.height_cm || '—' }} cm</text><text class="f-k">身高</text></view>
          <view class="fact"><text class="f-ico">⚖️</text><text class="f-v">{{ m.weight_kg || '—' }} kg</text><text class="f-k">体重</text></view>
          <view class="fact"><text class="f-ico">🎂</text><text class="f-v">{{ m.birthday ? m.birthday.slice(0, 10) : '—' }}</text><text class="f-k">生日</text></view>
        </view>
        <view v-if="m.id === me && editingMember" class="edit-form">
          <view class="field"><text class="lb">亲密称呼</text><input class="ipt" v-model="memberForm.call_name" placeholder="TA 叫你什么" /></view>
          <view class="field-row">
            <view class="field"><text class="lb">身高 cm</text><input class="ipt" type="number" v-model="memberForm.height_cm" placeholder="170" /></view>
            <view class="field"><text class="lb">体重 kg</text><input class="ipt" type="number" v-model="memberForm.weight_kg" placeholder="65" /></view>
          </view>
          <view class="field"><text class="lb">生日</text><DatePicker v-model="memberForm.birthday" placeholder="选择生日" :end="today" /></view>
          <view class="field"><text class="lb">星座</text><input class="ipt" v-model="memberForm.constellation" placeholder="金牛座" /></view>
          <view class="field"><text class="lb">喜好 / 忌口</text><input class="ipt" v-model="memberForm.preferencesText" placeholder="咖啡、爬山、不吃香菜" /></view>
          <view class="form-actions">
            <view class="btn-ghost" @tap="editingMember = false">取消</view>
            <view class="btn-solid" @tap="saveMember">保存</view>
          </view>
        </view>
      </view>
    </view>

    <!-- 关系锚点 -->
    <view class="card section-card animate-in">
      <view class="sec-head">
        <view class="sec-title"><text class="sec-ico">⚓</text> 我们的锚点</view>
        <text class="edit-btn" @tap="toggleCoupleEdit">✎</text>
      </view>
      <block v-if="!editingCouple">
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
      </block>
      <view v-else class="edit-form">
        <view class="field"><text class="lb">确定关系日</text><DatePicker v-model="coupleForm.relation_since" placeholder="选择确定关系日" :end="today" /></view>
        <view class="field"><text class="lb">第一次见面</text><DatePicker v-model="coupleForm.first_met_date" placeholder="选择第一次见面日" :end="today" /></view>
        <view class="field"><text class="lb">相处模式</text>
          <view class="seg">
            <view class="seg-item" :class="!coupleForm.long_distance && 'on'" @tap="coupleForm.long_distance = false">同城厮守</view>
            <view class="seg-item" :class="coupleForm.long_distance && 'on'" @tap="coupleForm.long_distance = true">异地恋</view>
          </view>
        </view>
        <view class="form-actions">
          <view class="btn-ghost" @tap="editingCouple = false">取消</view>
          <view class="btn-solid" @tap="saveCouple">保存</view>
        </view>
      </view>

      <view class="sub-head">
        <view class="sub-title"><text class="sec-ico">🎉</text> 纪念日</view>
        <text class="add-btn" @tap="toggleAddAnniversary">＋ 添加</text>
      </view>
      <view v-if="addingAnniversary" class="edit-form mini">
        <view class="field"><text class="lb">名称</text><input class="ipt" v-model="anniForm.title" placeholder="比如：恋爱1000天" /></view>
        <view class="field-row">
          <view class="field"><text class="lb">日期</text><DatePicker v-model="anniForm.date" placeholder="选择纪念日" /></view>
          <view class="field"><text class="lb">提前天数</text><input class="ipt" type="number" v-model="anniForm.remindDays" placeholder="7" /></view>
        </view>
        <view class="form-actions">
          <view class="btn-ghost" @tap="addingAnniversary = false">取消</view>
          <view class="btn-solid" @tap="addAnniversary">添加</view>
        </view>
      </view>
      <view v-for="a in anniversaries" :key="a.id" class="list-line">
        <text class="ll-icon">✦</text>
        <text class="ll-main">{{ a.title }}</text>
        <text class="ll-side">{{ a.date }} · 提前{{ a.remind_days }}天</text>
        <text class="del-btn" @tap="removeAnniversary(a.id)">×</text>
      </view>
      <view v-if="!anniversaries.length && !addingAnniversary" class="muted">还没有纪念日，点右上添加第一个吧</view>

      <view class="sub-head">
        <view class="sub-title"><text class="sec-ico">🌱</text> 一起要做的事</view>
        <text class="add-btn" @tap="toggleAddBucket">＋ 添加</text>
      </view>
      <view v-if="addingBucket" class="edit-form mini">
        <view class="field"><text class="lb">想一起做的事</text><input class="ipt" v-model="bucketForm.title" placeholder="比如：一起去看海" /></view>
        <view class="form-actions">
          <view class="btn-ghost" @tap="addingBucket = false">取消</view>
          <view class="btn-solid" @tap="addBucket">添加</view>
        </view>
      </view>
      <view v-for="b in bucketList" :key="b.id" class="list-line">
        <text class="ll-icon tap" @tap="toggleBucket(b.id)">{{ b.done ? '✅' : '⬜' }}</text>
        <text class="ll-main" :class="b.done && 'done'" @tap="toggleBucket(b.id)">{{ b.title }}</text>
        <text class="del-btn" @tap="removeBucket(b.id)">×</text>
      </view>
      <view v-if="!bucketList.length && !addingBucket" class="muted">还没有共同清单，点右上添加</view>
    </view>

    <!-- 敏感信息 -->
    <view class="card sensitive animate-in">
      <view class="sec-title"><text class="sec-ico">🔐</text> 私密小档案</view>
      <view class="s-desc">过敏源、忌口、愿望单……只有本人能看能改</view>
      <view v-if="!showSensitive" class="unlock" @tap="loadSensitive">轻触解锁 ♥</view>
      <block v-else>
        <textarea class="s-edit" v-model="sensitiveText" placeholder="用一句话记下：过敏源 / 忌口 / 礼物愿望…" />
        <view class="s-actions">
          <view class="btn-ghost" @tap="showSensitive = false">收起</view>
          <view class="btn-solid" @tap="saveSensitive">保存</view>
        </view>
      </block>
    </view>

    <!-- 回忆录入口：原 tabbar 位置调整为「打卡」，回忆录收在这里，功能不丢失 -->
    <view class="card more-entry animate-in" @tap="goMemoir">
      <text class="me-ico">📖</text>
      <view class="me-text">
        <view class="me-title">我们的回忆录</view>
        <view class="me-desc">把日子交给 AI，写成一封长信</view>
      </view>
      <text class="me-arrow">›</text>
    </view>

    <view class="privacy">🔒 私密存储 · 仅双人访问 · 永不公开</view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { onShareAppMessage } from '@dcloudio/uni-app';
import { api } from '@/api';
import DatePicker from '@/components/DatePicker.vue';
import { todayISODate } from '@/utils/date';
import {
  buildH5InviteLink,
  buildMiniInvitePath,
  copyText,
  enableMiniShareMenu,
  shareH5Invite,
  SHARE_COVER,
  SHARE_DESC,
  SHARE_TITLE,
} from '@/utils/invite';

const members = ref<any[]>([]);
const couple = ref<any>(null);
const anniversaries = ref<any[]>([]);
const bucketList = ref<any[]>([]);
const sensitive = ref<any>(null);
const sensitiveText = ref('');
const showSensitive = ref(false);
const me = ref('');
const inviteCode = ref('');
const inviteLink = computed(() => (inviteCode.value ? buildH5InviteLink(inviteCode.value) : ''));
const myNickname = computed(() => members.value.find((m) => m.id === me.value)?.nickname || 'TA');
const today = todayISODate();

/** 微信/抖音小程序：用户点「转发给好友」按钮或右上角转发时由平台回调，禁止代码主动拉起。 */
onShareAppMessage(() => {
  // 满员后右上角转发也不再携带邀请码，避免把已失效的邀请资格传出去
  if (members.value.length >= 2) {
    return { title: '我们的小宇宙', path: '/pages/index/index', imageUrl: SHARE_COVER, desc: SHARE_DESC };
  }
  return {
    title: inviteCode.value ? `${myNickname.value}邀请你加入我们的小宇宙 ♥` : SHARE_TITLE,
    path: inviteCode.value ? buildMiniInvitePath(inviteCode.value) : '/pages/auth/auth',
    imageUrl: SHARE_COVER,
    desc: SHARE_DESC, // 抖音小程序分享卡片描述
  };
});

const editingMember = ref(false);
const memberForm = ref<any>({ call_name: '', height_cm: '', weight_kg: '', birthday: '', constellation: '', preferencesText: '' });
const editingCouple = ref(false);
const coupleForm = ref<any>({ relation_since: '', first_met_date: '', long_distance: false });
const addingAnniversary = ref(false);
const anniForm = ref<any>({ title: '', date: '', remindDays: 7 });
const addingBucket = ref(false);
const bucketForm = ref<any>({ title: '' });

function toast(msg: string) { uni.showToast({ title: msg, icon: 'none' }); }

async function load() {
  try {
    const p = await api.profiles.me() as any;
    members.value = p.members || [];
    couple.value = p.couple || {};
    anniversaries.value = p.anniversaries || [];
    bucketList.value = p.bucketList || [];
    me.value = p.me || '';
    inviteCode.value = p.couple?.invite_code || '';
  } catch (e: any) { toast(e.message); }
}

async function copyInvite() {
  if (!inviteCode.value) { toast('邀请码还未生成'); return; }
  toast((await copyText(inviteCode.value)) ? '邀请码已复制' : '复制失败，请长按选择');
}

async function copyLink() {
  if (!inviteCode.value) { toast('邀请链接还未生成'); return; }
  const ok = await copyText(inviteLink.value || buildMiniInvitePath(inviteCode.value));
  toast(ok ? '邀请链接已复制，发给 TA 吧' : '复制失败，请长按链接');
}

async function shareLink() {
  if (!inviteCode.value) { toast('邀请链接还未生成'); return; }
  const r = await shareH5Invite(inviteCode.value, myNickname.value);
  if (r === 'system' || r === 'copied') toast(r === 'system' ? '分享面板已打开' : '链接已复制，发给 TA 吧');
  else if (r === 'failed') toast('分享失败，请点链接复制');
}

function toggleMemberEdit() {
  const m = members.value.find((x) => x.id === me.value) || {};
  memberForm.value = {
    call_name: m.call_name || '',
    height_cm: m.height_cm || '',
    weight_kg: m.weight_kg || '',
    birthday: m.birthday ? m.birthday.slice(0, 10) : '',
    constellation: m.constellation || '',
    preferencesText: typeof m.preferences === 'object' ? (m.preferences?.text || '') : (m.preferences || ''),
  };
  editingMember.value = !editingMember.value;
}

async function saveMember() {
  const f = memberForm.value;
  const patch: any = {
    call_name: f.call_name,
    birthday: f.birthday,
    constellation: f.constellation,
    height_cm: f.height_cm === '' ? null : Number(f.height_cm),
    weight_kg: f.weight_kg === '' ? null : Number(f.weight_kg),
    preferences: { text: f.preferencesText },
  };
  try {
    await api.profiles.updateMember(patch);
    toast('已保存');
    editingMember.value = false;
    await load();
  } catch (e: any) { toast(e.message); }
}

function toggleCoupleEdit() {
  coupleForm.value = {
    relation_since: couple.value?.relation_since?.slice(0, 10) || '',
    first_met_date: couple.value?.first_met_date?.slice(0, 10) || '',
    long_distance: !!couple.value?.long_distance,
  };
  editingCouple.value = !editingCouple.value;
}

async function saveCouple() {
  const f = coupleForm.value;
  try {
    await api.profiles.updateCouple({
      relation_since: f.relation_since || null,
      first_met_date: f.first_met_date || null,
      long_distance: f.long_distance,
    });
    toast('已保存');
    editingCouple.value = false;
    await load();
  } catch (e: any) { toast(e.message); }
}

function toggleAddAnniversary() {
  anniForm.value = { title: '', date: '', remindDays: 7 };
  addingAnniversary.value = !addingAnniversary.value;
}

async function addAnniversary() {
  const f = anniForm.value;
  if (!f.title || !f.date) { toast('请填名称和日期'); return; }
  try {
    await api.profiles.addAnniversary({ title: f.title, date: f.date, remindDays: Number(f.remindDays) || 7 });
    toast('已添加');
    addingAnniversary.value = false;
    await load();
  } catch (e: any) { toast(e.message); }
}

async function removeAnniversary(id: string) {
  try { await api.profiles.removeAnniversary(id); toast('已删除'); await load(); }
  catch (e: any) { toast(e.message); }
}

function toggleAddBucket() {
  bucketForm.value = { title: '' };
  addingBucket.value = !addingBucket.value;
}

async function addBucket() {
  if (!bucketForm.value.title) { toast('请填内容'); return; }
  try {
    await api.profiles.addBucket({ title: bucketForm.value.title });
    toast('已添加');
    addingBucket.value = false;
    await load();
  } catch (e: any) { toast(e.message); }
}

async function toggleBucket(id: string) {
  try { await api.profiles.toggleBucket(id); await load(); }
  catch (e: any) { toast(e.message); }
}

async function removeBucket(id: string) {
  try { await api.profiles.removeBucket(id); toast('已删除'); await load(); }
  catch (e: any) { toast(e.message); }
}

async function loadSensitive() {
  try {
    sensitive.value = await api.profiles.sensitive() as any;
    sensitiveText.value = sensitive.value?.text || JSON.stringify(sensitive.value || {});
    showSensitive.value = true;
  } catch (e: any) { toast(e.message); }
}

async function saveSensitive() {
  try {
    await api.profiles.updateSensitive({ text: sensitiveText.value });
    toast('已保存');
    showSensitive.value = false;
  } catch (e: any) { toast(e.message); }
}

function goMemoir() { uni.navigateTo({ url: '/pages/memoir/memoir' }); }

onMounted(() => {
  enableMiniShareMenu();
  load();
});
</script>

<style scoped>
.page { min-height: 100vh; padding: 28px 18px 48px; overflow: hidden; }
.orb-1 { width: 200px; height: 200px; top: -70px; left: -70px; opacity: .4; }

.head { margin-bottom: 20px; position: relative; z-index: 1; }
.eyebrow { font-size: 10px; letter-spacing: .2em; color: var(--brand-rose); font-weight: 700; }
.title { font-size: 28px; font-weight: 800; margin-top: 4px; }
.title-emoji { font-size: 21px; }
.sub { font-size: 12px; color: var(--ink-2); margin-top: 6px; }

.card { background: var(--surface-warm); border: 1px solid var(--hairline); border-radius: var(--r-card); box-shadow: var(--card-shadow); }
.invite-card { padding: 18px; margin-bottom: 14px; position: relative; z-index: 1; background: linear-gradient(135deg, #FFF6F0, #FDEEF1); border-color: rgba(224,122,95,.18); }
.full-tip { margin-bottom: 14px; padding: 12px 16px; position: relative; z-index: 1; border-radius: var(--r-pill); background: linear-gradient(135deg, var(--brand-coral-tint), var(--brand-rose-soft)); border: 1px solid rgba(224,122,95,.14); font-size: 12px; color: var(--brand-coral-deep); text-align: center; }
.ic-top { display: flex; align-items: center; gap: 12px; }
.ic-icon { font-size: 26px; }
.ic-titles { flex: 1; }
.ic-title { font-size: 15px; font-weight: 750; }
.ic-desc { font-size: 11px; color: var(--ink-2); margin-top: 3px; }
.ic-link { display: flex; align-items: center; gap: 8px; margin-top: 14px; padding: 11px 14px; background: rgba(255,255,255,.9); border: 1px solid rgba(224,122,95,.22); border-radius: 14px; }
.ic-link-url { flex: 1; min-width: 0; font-size: 11px; color: var(--ink-1); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ic-copy { font-size: 11px; color: var(--brand-coral-deep); font-weight: 700; flex-shrink: 0; }
.share-cta { width: 100%; height: 42px; line-height: 42px; margin-top: 10px; padding: 0 12px; border: none; border-radius: 14px; background: linear-gradient(135deg, #E88A6E, var(--brand-coral-deep)); color: #fff; font-size: 13px; font-weight: 700; text-align: center; box-shadow: 0 6px 16px rgba(198,93,67,.2); }
.share-cta::after { border: none; }
.ic-code-row { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; padding: 9px 14px; background: rgba(255,255,255,.6); border-radius: 12px; }
.ic-code-code { font-size: 11px; color: var(--ink-2); font-family: monospace; }
.ic-hint { font-size: 10px; color: var(--ink-3); margin-top: 10px; }

.pair { position: relative; z-index: 1; }
.member { padding: 18px; margin-bottom: 12px; }
.member-1 { background: linear-gradient(135deg, #FFFCFA, #FDF4F6); }
.m-head { display: flex; align-items: center; gap: 12px; }
.avatar { width: 54px; height: 54px; border-radius: 18px; color: #fff; font-size: 24px; font-weight: 700; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(198,93,67,.22); }
.av-0 { background: linear-gradient(135deg, #EFAF7D, #E07A5F); }
.av-1 { background: linear-gradient(135deg, #D98A96, #A99BC7); }
/* 小屏长昵称不能把编辑按钮和 ♥ 挤出屏幕：昵称区可收缩并省略 */
.m-names { flex: 1; min-width: 0; }
.m-name { display: flex; align-items: center; min-width: 0; font-size: 17px; font-weight: 750; }
.m-nick { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.me-tag { flex-shrink: 0; font-size: 10px; font-weight: 600; color: #fff; background: var(--brand-coral); padding: 2px 7px; border-radius: 8px; margin-left: 6px; vertical-align: middle; }
.m-call { font-size: 11px; color: var(--ink-2); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.m-heart { flex-shrink: 0; font-size: 20px; color: var(--brand-coral); opacity: .7; }
.edit-btn { flex-shrink: 0; width: 32px; height: 32px; border-radius: 10px; background: var(--brand-coral-tint); color: var(--brand-coral-deep); font-size: 15px; display: flex; align-items: center; justify-content: center; }
.facts { display: flex; gap: 8px; margin-top: 16px; }
.fact { flex: 1; background: var(--bg-deep); border-radius: 14px; padding: 12px 6px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 3px; }
.f-ico { font-size: 15px; }
.f-v { font-size: 13px; font-weight: 700; }
.f-k { font-size: 10px; color: var(--ink-3); }

.section-card { padding: 20px; margin-top: 16px; }
.sec-head { display: flex; align-items: center; justify-content: space-between; }
.sec-title { font-size: 14px; font-weight: 750; display: flex; align-items: center; gap: 6px; }
.sec-ico { font-size: 15px; }
.sub-head { display: flex; align-items: center; justify-content: space-between; margin-top: 22px; }
.sub-title { font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 6px; color: var(--ink-1); }
.add-btn { font-size: 12px; color: var(--brand-coral-deep); font-weight: 650; padding: 4px 10px; background: var(--brand-coral-tint); border-radius: 10px; }
.anchor-grid { display: flex; gap: 8px; margin-top: 14px; }
.anchor { flex: 1; background: var(--brand-coral-tint); border-radius: 14px; padding: 12px 8px; text-align: center; display: flex; flex-direction: column; gap: 5px; }
.a-label { font-size: 10px; color: var(--ink-2); }
.a-value { font-size: 12px; font-weight: 700; color: var(--brand-coral-deep); }
.list-line { display: flex; align-items: center; gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--hairline); font-size: 12px; }
.ll-icon { color: var(--brand-coral); }
.ll-icon.tap, .ll-main { cursor: pointer; }
.ll-main { flex: 1; color: var(--ink-1); }
.ll-main.done { text-decoration: line-through; color: var(--ink-3); }
.ll-side { font-size: 10px; color: var(--ink-3); }
.del-btn { font-size: 17px; color: var(--ink-3); padding: 0 4px; }
.muted { font-size: 11px; color: var(--ink-3); padding: 10px 0; }

.edit-form { margin-top: 14px; padding: 14px; background: var(--bg-deep); border-radius: 16px; }
.edit-form.mini { margin-top: 10px; }
.field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 10px; flex: 1; }
.field-row { display: flex; gap: 10px; }
.lb { font-size: 11px; color: var(--ink-2); }
.ipt { width: 100%; height: 36px; padding: 0 12px; background: var(--surface-warm); border: 1px solid var(--hairline); border-radius: 10px; font-size: 13px; color: var(--ink-0); }
.seg { display: flex; gap: 6px; }
.seg-item { flex: 1; text-align: center; padding: 8px; border-radius: 10px; background: var(--surface-warm); border: 1px solid var(--hairline); font-size: 12px; color: var(--ink-2); }
.seg-item.on { background: var(--brand-coral); color: #fff; border-color: var(--brand-coral); }
.form-actions { display: flex; gap: 10px; margin-top: 4px; }
.btn-ghost { flex: 1; text-align: center; padding: 10px; border-radius: 12px; background: var(--surface-warm); border: 1px solid var(--hairline); font-size: 13px; color: var(--ink-2); }
.btn-solid { flex: 1; text-align: center; padding: 10px; border-radius: 12px; background: linear-gradient(135deg, var(--brand-coral), var(--brand-rose)); color: #fff; font-size: 13px; font-weight: 650; }

.sensitive { padding: 20px; margin-top: 16px; }
.s-desc { font-size: 11px; color: var(--ink-2); margin-top: 8px; }
.unlock { margin-top: 14px; padding: 14px; text-align: center; background: linear-gradient(135deg, var(--brand-coral-tint), var(--brand-rose-soft)); border: 1px dashed rgba(224,122,95,.3); border-radius: 14px; font-size: 13px; color: var(--brand-coral-deep); font-weight: 600; }
.s-edit { width: 100%; min-height: 90px; margin-top: 12px; padding: 12px; background: var(--bg-deep); border-radius: 14px; font-size: 12px; color: var(--ink-1); line-height: 1.7; }
.s-actions { display: flex; gap: 10px; margin-top: 10px; }

.more-entry { display: flex; align-items: center; gap: 12px; padding: 16px 18px; margin-top: 18px; position: relative; z-index: 1; }
.me-ico { font-size: 24px; }
.me-text { flex: 1; }
.me-title { font-size: 14px; font-weight: 700; color: var(--ink-0); }
.me-desc { font-size: 11px; color: var(--ink-2); margin-top: 3px; }
.me-arrow { font-size: 22px; color: var(--brand-coral); }

.privacy { text-align: center; font-size: 11px; color: var(--ink-3); margin-top: 26px; }
</style>
