<template>
  <view class="page bg-ambient">
    <view class="orb orb-apricot orb-1"></view>

    <view class="head animate-in">
      <view class="eyebrow">WRITE A MOMENT</view>
      <view class="title">记一笔 ♥</view>
      <view class="sub">今天的小事，也值得被好好收藏</view>
    </view>

    <view class="card editor animate-in">
      <view class="date-line">
        <text class="cal">📅</text>
        <text>{{ todayLabel }}</text>
      </view>

      <input v-model="form.title" class="title-input" placeholder="给这一天起个名字（可选）" placeholder-class="ph" />
      <view class="title-underline"></view>
      <textarea v-model="form.content" class="content-input" placeholder="今天发生了什么？\n\n一顿饭、一场电影、一句俏皮话……\n琐事也值得被记住。" placeholder-class="ph" :maxlength="-1" />

      <view class="divider"></view>

      <view class="row">
        <view class="row-label"><text class="r-emoji">💭</text> 此刻心情</view>
        <view class="moods">
          <text v-for="m in moods" :key="m" :class="['mood', form.mood === m && 'on']" @tap="form.mood = m">{{ moodIcon(m) }} {{ m }}</text>
        </view>
      </view>

      <view class="row loc-row">
        <view class="row-label"><text class="r-emoji">📍</text> 在哪里</view>
        <input v-model="form.location" class="loc-input" placeholder="写下地点（可选）" placeholder-class="ph" />
      </view>

      <view class="divider"></view>

      <view class="section-head">
        <view class="section-title"><text class="r-emoji">🖼</text> 加几张照片</view>
        <text class="section-hint">最多 9 个</text>
      </view>
      <view class="media-grid">
        <view v-for="(m, i) in media" :key="i" class="media">
          <image v-if="m.kind === 'image'" :src="m.localPath" mode="aspectFill" class="thumb" />
          <view v-else class="thumb video">▶<text class="vlabel">视频</text></view>
          <text class="del" @tap="removeMedia(i)">×</text>
        </view>
        <view class="add" @tap="pick">
          <text class="plus">＋</text>
          <text class="add-label">照片/视频</text>
        </view>
      </view>

      <button class="primary save-btn" :loading="saving" @tap="save">收藏这一天 ♥</button>
      <view class="hint">🔒 私密存储 · 只有你们两个人能看见</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { api } from '@/api';
import { chooseImages, chooseVideo, pickMediaKind, readFileBuffer } from '@/platform';

const moods = ['开心', '日常', '感动', '吵闹', '想念', '疲惫'];
const moodIcons: Record<string, string> = { 开心: '😊', 日常: '☺️', 感动: '🥹', 吵闹: '😜', 想念: '🥺', 疲惫: '😌' };
function moodIcon(m: string) { return moodIcons[m] || '♥'; }

const todayLabel = computed(() => {
  const d = new Date();
  const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · ${weeks[d.getDay()]}`;
});

const form = ref({ title: '', content: '', mood: '日常', location: '' });
const media = ref<{ kind: string; localPath: string; objectKey: string; ext: string }[]>([]);
const saving = ref(false);

async function pick() {
  try {
    const left = 9 - media.value.length;
    if (left <= 0) { uni.showToast({ title: '最多加 9 个哦', icon: 'none' }); return; }
    // H5 没有 uni.chooseMedia，改为先选类型再走全端都支持的 chooseImage/chooseVideo
    const kind = await pickMediaKind();
    const files = kind === 'video' ? await chooseVideo() : await chooseImages(left);
    for (const f of files) {
      const ext = f.fileType === 'video'
        ? (f.tempFilePath.split('.').pop()?.toLowerCase() || 'mp4')
        : (f.tempFilePath.split('.').pop()?.toLowerCase() || 'jpg');
      const sign = await api.storage.presign(f.fileType, ext) as any;
      const buffer = await readFileBuffer(f.tempFilePath);
      await api.storage.upload(sign.objectKey, buffer);
      media.value.push({ kind: f.fileType, localPath: f.tempFilePath, objectKey: sign.objectKey, ext });
    }
  } catch (e: any) {
    if (e?.message !== '已取消') uni.showToast({ title: e.message || '选择素材失败', icon: 'none' });
  }
}

function removeMedia(i: number) { media.value.splice(i, 1); }

async function save() {
  if (!form.value.content.trim() && !media.value.length) {
    uni.showToast({ title: '写点什么或加张图吧', icon: 'none' });
    return;
  }
  saving.value = true;
  try {
    await api.diary.create({
      ...form.value,
      assets: media.value.map((m) => ({ kind: m.kind, objectKey: m.objectKey })),
    });
    uni.showToast({ title: '已收藏 ♥', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 500);
  } catch (e: any) {
    uni.showToast({ title: e.message, icon: 'none' });
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.page { min-height: 100vh; padding: 28px 18px 60px; overflow: hidden; }
.orb-1 { width: 200px; height: 200px; top: -70px; right: -70px; opacity: .35; }

.head { margin-bottom: 20px; position: relative; z-index: 1; }
.eyebrow { font-size: 10px; letter-spacing: .2em; color: var(--brand-coral); font-weight: 700; }
.title { font-size: 28px; font-weight: 800; margin-top: 4px; }
.sub { font-size: 12px; color: var(--ink-2); margin-top: 6px; }

.editor { padding: 22px; position: relative; z-index: 1; }
.date-line { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--ink-2); margin-bottom: 16px; }
.cal { font-size: 14px; }
.title-input { font-size: 20px; font-weight: 700; width: 100%; height: 44px; color: var(--ink-0); }
.ph { color: var(--ink-3); }
.title-underline { height: 2px; width: 36px; border-radius: 2px; background: var(--brand-coral); margin: 2px 0 12px; }
.content-input { width: 100%; min-height: 150px; font-size: 14px; line-height: 1.8; color: var(--ink-1); }

.divider { height: 1px; background: var(--hairline); margin: 18px 0; }
.row { margin-bottom: 16px; }
.row-label { font-size: 12px; color: var(--ink-1); font-weight: 600; margin-bottom: 10px; }
.r-emoji { margin-right: 4px; }
.moods { display: flex; flex-wrap: wrap; gap: 8px; }
.mood { font-size: 12px; padding: 7px 14px; border-radius: var(--r-pill); background: var(--bg-deep); color: var(--ink-1); transition: all .18s ease; }
.mood.on { background: var(--brand-coral-soft); color: var(--brand-coral-deep); font-weight: 700; box-shadow: inset 0 0 0 1px rgba(224,122,95,.25); }
.loc-row { display: flex; align-items: center; gap: 12px; }
.loc-row .row-label { margin-bottom: 0; white-space: nowrap; }
.loc-input { flex: 1; font-size: 13px; height: 38px; background: var(--bg-deep); border-radius: 12px; padding: 0 12px; }

.section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.section-title { font-size: 12px; color: var(--ink-1); font-weight: 600; }
.section-hint { font-size: 10px; color: var(--ink-3); }
.media-grid { display: flex; gap: 10px; flex-wrap: wrap; }
.media { position: relative; }
.thumb { width: 76px; height: 76px; border-radius: 14px; box-shadow: var(--card-shadow-soft); }
.video { background: linear-gradient(135deg, #E0D5EF, #A99BC7); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 22px; position: relative; }
.vlabel { position: absolute; bottom: 8px; font-size: 9px; }
.del { position: absolute; right: -6px; top: -6px; width: 22px; height: 22px; line-height: 20px; text-align: center; border-radius: 50%; background: rgba(61,50,48,.75); color: #fff; font-size: 14px; }
.add { width: 76px; height: 76px; border-radius: 14px; border: 1.5px dashed rgba(224,122,95,.4); background: var(--brand-coral-tint); display: flex; flex-direction: column; align-items: center; justify-content: center; }
.plus { font-size: 28px; color: var(--brand-coral); line-height: 1; }
.add-label { font-size: 9px; color: var(--ink-2); margin-top: 4px; }

.save-btn { width: 100%; height: 48px; line-height: 48px; font-size: 15px; margin-top: 26px; }
.hint { text-align: center; font-size: 11px; color: var(--ink-3); margin-top: 14px; }
</style>
