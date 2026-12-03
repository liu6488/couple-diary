<template>
  <view class="page bg-ambient">
    <view class="orb orb-coral orb-1"></view>
    <view class="orb orb-apricot orb-2"></view>

    <view class="head animate-in">
      <view class="eyebrow">MUTUAL CHECK-IN · {{ todayText }}</view>
      <view class="title">监督打卡 <text class="heart">♥</text></view>
      <view class="sub">你布置，TA 执行；TA 偷懒，你督促</view>
    </view>

    <!-- 今日进度 -->
    <view class="progress-card animate-in">
      <view class="pc-top">
        <view>
          <view class="pc-label">今日进度</view>
          <view class="pc-num">{{ doneCount }}<text class="pc-slash"> / {{ activeCount }}</text></view>
        </view>
        <view v-if="unreadCount" class="pc-badge">{{ unreadCount }} 条未读</view>
      </view>
      <view class="bar"><view class="bar-fill" :style="{ width: percent + '%' }"></view></view>
      <view class="pc-foot">完成率 {{ percent }}% · 一起把小日子过成好习惯</view>
    </view>

    <!-- 分段 -->
    <view class="seg animate-in">
      <view class="seg-item" :class="scope === 'assigned' && 'on'" @tap="switchScope('assigned')">我的任务</view>
      <view class="seg-item" :class="scope === 'created' && 'on'" @tap="switchScope('created')">我发起的</view>
      <view class="seg-item" :class="scope === 'notice' && 'on'" @tap="switchScope('notice')">
        消息<text v-if="unreadCount" class="dot"></text>
      </view>
    </view>

    <block v-if="scope !== 'notice'">
      <view class="section-head">
        <text class="section-title">{{ scope === 'assigned' ? 'TA 交代我的' : '我交代 TA 的' }}</text>
        <text class="add-link" @tap="openCreate">＋ 新建任务</text>
      </view>

      <view v-for="t in tasks" :key="t.id" class="task-card animate-in" :class="t.status !== 'active' && 'paused'">
        <view class="tc-head">
          <view class="tc-title-wrap">
            <text class="tc-emoji">{{ t.task_type === 'hook' ? '✅' : '🔢' }}</text>
            <text class="tc-title">{{ t.title }}</text>
          </view>
          <text class="tc-status" :class="t.record_id ? 'done' : 'todo'">
            {{ t.record_id ? '今日已完成' : (t.status === 'active' ? '待打卡' : '已暂停') }}
          </text>
        </view>

        <view class="tc-meta">
          <text class="meta-chip">{{ t.task_type === 'hook' ? '打钩' : '数值' }}</text>
          <text v-if="t.unit" class="meta-chip">{{ t.unit }}</text>
          <text v-if="t.target_value !== null && t.target_value !== undefined" class="meta-chip">目标 {{ t.target_value }}</text>
          <text v-if="t.remind_time" class="meta-chip">⏰ {{ t.remind_time }}</text>
        </view>

        <view class="tc-people">
          <text v-if="scope === 'assigned'">监督人：{{ t.creator_name }}</text>
          <text v-else>执行人：{{ t.executor_name }}</text>
        </view>

        <view v-if="scope === 'assigned' && t.status === 'active'" class="tc-actions">
          <block v-if="t.task_type === 'hook'">
            <view class="btn-primary" :class="t.record_id && 'btn-done'" @tap="doCheck(t)">
              {{ t.record_id ? '✓ 今日已打卡' : '今日打卡' }}
            </view>
          </block>
          <block v-else>
            <input
              class="num-input"
              type="number"
              v-model="drafts[t.id]"
              :placeholder="'输入' + (t.unit || '数值')"
            />
            <view class="btn-primary" @tap="doCheck(t)">记录数值</view>
          </block>
        </view>

        <view v-else-if="scope === 'created'" class="tc-actions">
          <view v-if="t.status === 'active'" class="btn-ghost" :class="t.record_id && 'disabled'" @tap="doRemind(t)">
            📣 {{ t.record_id ? 'TA 已打卡' : '督促 TA' }}
          </view>
          <view v-if="t.status !== 'closed'" class="btn-ghost" @tap="toggleTask(t)">
            {{ t.status === 'active' ? '暂停' : '恢复' }}
          </view>
        </view>

        <view class="tc-foot" @tap="openRecords(t)">查看打卡记录 ›</view>
      </view>

      <view v-if="!tasks.length" class="empty-card">
        <view class="empty-emoji">🌱</view>
        <view class="empty-title">还没有打卡任务</view>
        <view class="empty-desc">点右上「新建任务」给 TA 布置一件小事吧</view>
      </view>
    </block>

    <block v-else>
      <view v-for="n in notices" :key="n.id" class="notice" :class="n.read_status ? '' : 'unread'" @tap="readNotice(n)">
        <view class="n-top">
          <text class="n-icon">{{ n.type === 'remind' ? '📣' : '📝' }}</text>
          <text class="n-type">{{ n.type === 'remind' ? '督促' : '新任务' }}</text>
          <text class="n-time">{{ shortTime(n.created_at) }}</text>
        </view>
        <view class="n-content">{{ n.content }}</view>
        <view v-if="!n.read_status" class="n-tip">轻触标为已读</view>
      </view>
      <view v-if="!notices.length" class="empty-card">
        <view class="empty-emoji">💌</view>
        <view class="empty-title">消息空空的</view>
        <view class="empty-desc">布置任务或督促 TA 后，这里会有回音</view>
      </view>
    </block>

    <!-- 新建任务弹层 -->
    <view v-if="showCreate" class="mask" @tap="closeCreate">
      <view class="sheet" @tap.stop>
        <view class="sheet-head">
          <text class="sheet-title">给 TA 布置打卡</text>
          <text class="sheet-close" @tap="closeCreate">×</text>
        </view>

        <view class="sheet-body">
          <view class="field">
            <text class="lb">任务名称</text>
            <input class="ipt" v-model="form.title" placeholder="比如：每天喝水 8 杯" />
          </view>

          <view class="field">
            <text class="lb">打卡方式</text>
            <view class="seg mini">
              <view class="seg-item" :class="form.taskType === 'hook' && 'on'" @tap="form.taskType = 'hook'">✅ 打钩</view>
              <view class="seg-item" :class="form.taskType === 'numeric' && 'on'" @tap="form.taskType = 'numeric'">🔢 数值</view>
            </view>
          </view>

          <view class="field">
            <text class="lb">执行人 <text class="lb-hint">· 点选成员</text></text>
            <view class="people-picker">
              <view
                v-for="m in members"
                :key="m.id"
                class="person"
                :class="form.executorId === m.id && 'on'"
                @tap="pickExecutor(m)"
              >
                <text class="person-avatar">{{ m.id === me ? '我' : 'TA' }}</text>
                <text class="person-name">{{ m.nickname }}</text>
                <text v-if="form.executorId === m.id" class="person-check">✓</text>
              </view>
            </view>
          </view>

          <view v-if="form.taskType === 'numeric'" class="field-row">
            <view class="field">
              <text class="lb">单位</text>
              <input class="ipt" v-model="form.unit" placeholder="kg / 杯" />
              <view class="chips">
                <text v-for="u in unitOptions" :key="u" class="chip" :class="form.unit === u && 'on'" @tap="form.unit = form.unit === u ? '' : u">{{ u }}</text>
              </view>
            </view>
            <view class="field">
              <text class="lb">目标值（可选）</text>
              <input class="ipt" type="number" v-model="form.targetValue" placeholder="60" />
            </view>
          </view>

          <view class="field">
            <text class="lb">每日提醒（可选） <text class="lb-hint">· 可点选或自行输入</text></text>
            <view class="chips">
              <text v-for="t in timeOptions" :key="t" class="chip" :class="form.remindTime === t && 'on'" @tap="form.remindTime = form.remindTime === t ? '' : t">{{ t }}</text>
            </view>
            <input class="ipt" v-model="form.remindTime" placeholder="09:00" />
          </view>
        </view>

        <view class="sheet-actions">
          <view class="btn-ghost" @tap="closeCreate">取消</view>
          <view class="btn-primary" @tap="submitCreate">创建任务</view>
        </view>
      </view>
    </view>

    <!-- 打卡记录弹层 -->
    <view v-if="showRecords" class="mask" @tap="showRecords = false">
      <view class="sheet" @tap.stop>
        <view class="sheet-head">
          <text class="sheet-title">{{ recordTask?.title || '打卡记录' }}</text>
          <text class="sheet-close" @tap="showRecords = false">×</text>
        </view>
        <view class="sheet-body">
          <view v-for="r in records" :key="r.id" class="record-line">
            <text class="r-date">{{ r.record_date }}</text>
            <text class="r-value">{{ r.value === null ? '已打卡' : r.value + (recordTask?.unit || '') }}</text>
            <text class="r-ok">✓</text>
          </view>
          <view v-if="!records.length" class="muted">还没有记录，今天就开始吧</view>
        </view>
        <view class="sheet-actions">
          <view class="btn-primary wide" @tap="showRecords = false">知道了</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { api, getToken } from '@/api';

const scope = ref<'assigned' | 'created' | 'notice'>('assigned');
const tasks = ref<any[]>([]);
const notices = ref<any[]>([]);
const members = ref<any[]>([]);
const me = ref('');
const drafts = ref<Record<string, string>>({});
const showCreate = ref(false);
const form = ref({ title: '', taskType: 'hook', executorId: '', unit: '', targetValue: '', remindTime: '' });
const unitOptions = ['kg', '杯', '页', '分钟', '次'];
const timeOptions = ['08:00', '09:00', '12:00', '21:00'];
const showRecords = ref(false);
const recordTask = ref<any>(null);
const records = ref<any[]>([]);

const todayText = computed(() => {
  const d = new Date();
  const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 · ${weeks[d.getDay()]}`;
});
const partner = computed(() => members.value.find((m) => m.id !== me.value) || null);
const partnerName = computed(() => partner.value?.nickname || '先邀请 TA 入住');
const activeCount = computed(() => tasks.value.filter((t: any) => t.status === 'active').length);
const doneCount = computed(() => tasks.value.filter((t: any) => t.status === 'active' && t.record_id).length);
const percent = computed(() => (activeCount.value ? Math.round((doneCount.value / activeCount.value) * 100) : 0));
const unreadCount = computed(() => notices.value.filter((n: any) => !n.read_status).length);

function toast(msg: string) { uni.showToast({ title: msg, icon: 'none' }); }

function shortTime(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function loadNotices() {
  notices.value = (await api.checkin.notifications()) as any[];
}

async function loadTasks() {
  tasks.value = (await api.checkin.tasks(scope.value === 'created' ? 'created' : 'assigned')) as any[];
}

async function load() {
  if (!getToken()) {
    uni.navigateTo({ url: '/pages/auth/auth' });
    return;
  }
  try {
    const p = (await api.profiles.me()) as any;
    members.value = p.members || [];
    me.value = p.me || '';
    await Promise.all([loadTasks(), loadNotices()]);
  } catch (e: any) {
    if (e.message?.includes('登录') || e.message?.includes('过期')) {
      uni.navigateTo({ url: '/pages/auth/auth' });
    } else {
      toast(e.message);
    }
  }
}

function switchScope(s: 'assigned' | 'created' | 'notice') {
  scope.value = s;
  if (s !== 'notice') loadTasks().catch((e: any) => toast(e.message));
}

function openCreate() {
  if (!partner.value) {
    toast('先邀请 TA 入住再布置任务');
    return;
  }
  form.value.executorId = partner.value.id;
  showCreate.value = true;
}

function closeCreate() {
  showCreate.value = false;
}

function pickExecutor(m: any) {
  // 双人池规则：任务需由对方执行，自己不可被指派（后端亦会拒绝）
  if (m.id === me.value) {
    toast('按约定，任务要交给 TA 执行哦 ♥');
    return;
  }
  form.value.executorId = m.id;
}

async function submitCreate() {
  if (!partner.value) return;
  if (!form.value.title.trim()) { toast('请填写任务名称'); return; }
  if (!form.value.executorId) { toast('请选择执行人'); return; }
  try {
    await api.checkin.create({
      title: form.value.title.trim(),
      taskType: form.value.taskType,
      executorId: form.value.executorId,
      unit: form.value.unit,
      targetValue: form.value.targetValue,
      remindTime: form.value.remindTime,
    });
    showCreate.value = false;
    form.value = { title: '', taskType: 'hook', executorId: partner.value.id, unit: '', targetValue: '', remindTime: '' };
    scope.value = 'created';
    await Promise.all([loadTasks(), loadNotices()]);
    toast('已布置给 TA ♥');
  } catch (e: any) { toast(e.message); }
}

async function doCheck(t: any) {
  try {
    await api.checkin.check(t.id, t.task_type === 'numeric' ? { value: drafts.value[t.id] } : {});
    await loadTasks();
    toast('打卡成功 ♥');
  } catch (e: any) { toast(e.message); }
}

async function doRemind(t: any) {
  if (t.record_id) return;
  try {
    await api.checkin.remind(t.id);
    await loadNotices();
    toast('已督促 TA 📣');
  } catch (e: any) { toast(e.message); }
}

async function toggleTask(t: any) {
  try {
    await api.checkin.updateTask(t.id, { status: t.status === 'active' ? 'paused' : 'active' });
    await loadTasks();
  } catch (e: any) { toast(e.message); }
}

async function readNotice(n: any) {
  if (n.read_status) return;
  try {
    await api.checkin.readNotification(n.id);
    n.read_status = true;
  } catch (e: any) { toast(e.message); }
}

async function openRecords(t: any) {
  try {
    recordTask.value = t;
    records.value = (await api.checkin.records(t.id)) as any[];
    showRecords.value = true;
  } catch (e: any) { toast(e.message); }
}

onMounted(load);
</script>

<style scoped>
.page { min-height: 100vh; padding: 26px 18px 60px; overflow: hidden; }
.orb-1 { width: 210px; height: 210px; top: -70px; right: -70px; }
.orb-2 { width: 180px; height: 180px; top: 330px; left: -90px; opacity: .3; }

.head { margin-bottom: 18px; position: relative; z-index: 1; }
.eyebrow { font-size: 10px; letter-spacing: .14em; color: var(--brand-coral); font-weight: 700; }
.title { font-size: 28px; font-weight: 800; margin-top: 4px; color: var(--ink-0); }
.heart { font-size: 20px; color: var(--brand-rose); }
.sub { font-size: 12px; color: var(--ink-2); margin-top: 6px; }

.progress-card { position: relative; z-index: 1; padding: 20px; border-radius: var(--r-card); background: linear-gradient(145deg, #F09677, #D2654B); color: #fff; box-shadow: 0 16px 38px rgba(198,93,67,.26); }
.pc-top { display: flex; justify-content: space-between; align-items: flex-start; }
.pc-label { font-size: 12px; opacity: .9; }
.pc-num { font-size: 42px; font-weight: 800; line-height: 1.2; margin-top: 2px; }
.pc-slash { font-size: 18px; opacity: .8; font-weight: 600; }
.pc-badge { font-size: 10px; padding: 6px 10px; border-radius: var(--r-pill); background: rgba(255,255,255,.22); }
.bar { height: 8px; border-radius: var(--r-pill); background: rgba(255,255,255,.25); margin-top: 12px; overflow: hidden; }
.bar-fill { height: 100%; border-radius: var(--r-pill); background: #fff; transition: width .35s ease; }
.pc-foot { font-size: 11px; opacity: .85; margin-top: 10px; }

.seg { display: flex; gap: 6px; padding: 5px; margin-top: 18px; border-radius: var(--r-pill); background: var(--surface-warm); border: 1px solid var(--hairline); box-shadow: var(--card-shadow-soft); position: relative; z-index: 1; }
.seg-item { flex: 1; text-align: center; font-size: 12px; font-weight: 600; color: var(--ink-2); padding: 9px 0; border-radius: var(--r-pill); }
.seg-item.on { color: #fff; background: linear-gradient(135deg, #E88A6E, var(--brand-coral-deep)); box-shadow: 0 5px 14px rgba(198,93,67,.22); }
.dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: var(--danger); margin-left: 4px; vertical-align: middle; }

.section-head { display: flex; justify-content: space-between; align-items: center; margin: 22px 2px 12px; position: relative; z-index: 1; }
.section-title { font-size: 15px; font-weight: 750; color: var(--ink-0); }
.add-link { font-size: 12px; color: var(--brand-coral); font-weight: 700; }

.task-card { position: relative; z-index: 1; background: var(--surface-warm); border: 1px solid var(--hairline); border-radius: var(--r-card-sm); padding: 16px; margin-bottom: 12px; box-shadow: var(--card-shadow-soft); }
.task-card.paused { opacity: .68; }
.tc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.tc-title-wrap { display: flex; align-items: center; gap: 6px; flex: 1; }
.tc-emoji { font-size: 16px; }
.tc-title { font-size: 15px; font-weight: 750; color: var(--ink-0); }
.tc-status { font-size: 10px; padding: 4px 9px; border-radius: var(--r-pill); white-space: nowrap; }
.tc-status.done { color: var(--success); background: var(--brand-sage-soft); }
.tc-status.todo { color: var(--brand-coral-deep); background: var(--brand-coral-tint); }
.tc-meta { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.meta-chip { font-size: 10px; color: var(--ink-2); padding: 4px 9px; border-radius: var(--r-pill); background: var(--bg-deep); }
.tc-people { font-size: 11px; color: var(--ink-2); margin-top: 10px; }
.tc-actions { display: flex; gap: 8px; margin-top: 12px; }
.tc-foot { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--hairline); font-size: 11px; color: var(--brand-coral); text-align: right; }

.btn-primary { flex: 1; text-align: center; padding: 11px 0; border-radius: var(--r-pill); color: #fff; font-size: 13px; font-weight: 700; background: linear-gradient(135deg, #E88A6E, var(--brand-coral-deep)); box-shadow: 0 6px 16px rgba(198,93,67,.22); }
.btn-primary.btn-done { background: var(--brand-sage); box-shadow: none; }
.btn-ghost { flex: 1; text-align: center; padding: 11px 0; border-radius: var(--r-pill); color: var(--brand-coral-deep); font-size: 12px; font-weight: 600; background: var(--brand-coral-tint); border: 1px solid rgba(224,122,95,.2); }
.btn-ghost.disabled { color: var(--ink-3); background: var(--bg-deep); border-color: var(--hairline); }
/* uni-app H5 的 <input> 会编译成 <uni-input><input class="uni-input-input">，
   只写 padding 不会给外壳高度，内部 input 高度会塌成 0 导致完全无法点击聚焦。 */
.num-input { flex: 1; min-width: 0; height: 42px; line-height: 40px; padding: 0 12px; box-sizing: border-box; border-radius: var(--r-pill); background: var(--bg-deep); font-size: 13px; color: var(--ink-0); }
.num-input :deep(.uni-input-wrapper) { height: 100%; }
.num-input :deep(.uni-input-input) { height: 100%; line-height: 40px; }
.num-input :deep(.uni-input-placeholder) { line-height: 40px; }

.notice { position: relative; z-index: 1; background: var(--surface-warm); border: 1px solid var(--hairline); border-radius: var(--r-card-sm); padding: 15px 16px; margin-bottom: 10px; box-shadow: var(--card-shadow-soft); }
.notice.unread { border-left: 3px solid var(--brand-coral); }
.n-top { display: flex; align-items: center; gap: 6px; }
.n-icon { font-size: 15px; }
.n-type { font-size: 12px; font-weight: 700; color: var(--ink-0); }
.n-time { margin-left: auto; font-size: 10px; color: var(--ink-3); }
.n-content { font-size: 13px; color: var(--ink-1); margin-top: 8px; line-height: 1.6; }
.n-tip { font-size: 10px; color: var(--brand-coral); margin-top: 8px; }

.empty-card { position: relative; z-index: 1; text-align: center; padding: 38px 18px; background: var(--surface-warm); border: 1px dashed rgba(224,122,95,.28); border-radius: var(--r-card); }
.empty-emoji { font-size: 38px; }
.empty-title { font-size: 15px; font-weight: 700; margin-top: 8px; }
.empty-desc { font-size: 11px; color: var(--ink-2); margin-top: 6px; line-height: 1.6; }

.mask { position: fixed; inset: 0; background: rgba(61,50,48,.42); z-index: 9999; display: flex; align-items: flex-end; }
/* 弹层改为 flex 列：内容区独立滚动，按钮区常驻底部。
   84dvh 会在软键盘弹起时自动变矮，保证按钮不被键盘顶出可视区。 */
.sheet { width: 100%; max-height: 84vh; max-height: 84dvh; display: flex; flex-direction: column; overflow: hidden; background: var(--surface-warm); border-radius: 28px 28px 0 0; padding: 20px 18px calc(16px + env(safe-area-inset-bottom)); box-sizing: border-box; }
.sheet-head { flex-shrink: 0; display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.sheet-title { font-size: 17px; font-weight: 750; color: var(--ink-0); }
.sheet-close { font-size: 24px; color: var(--ink-2); line-height: 1; }
.sheet-body { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; }
.sheet-actions { flex-shrink: 0; position: sticky; bottom: 0; display: flex; gap: 10px; margin-top: 12px; padding-top: 12px; background: var(--surface-warm); border-top: 1px solid var(--hairline); }
.field { margin-bottom: 14px; }
.field-row { display: flex; gap: 10px; }
.field-row .field { flex: 1; min-width: 0; }
.lb { display: block; font-size: 11px; color: var(--ink-2); margin-bottom: 6px; font-weight: 600; }
.lb-hint { font-size: 10px; color: var(--ink-3); font-weight: 400; }
/* 显式高度 + :deep 保证 uni-app 内部原生 input 可点击聚焦 */
.ipt { width: 100%; height: 46px; line-height: 44px; box-sizing: border-box; padding: 0 14px; border-radius: 14px; background: var(--bg-deep); border: 1px solid var(--hairline); font-size: 13px; color: var(--ink-0); }
.ipt :deep(.uni-input-wrapper) { height: 100%; }
.ipt :deep(.uni-input-input) { height: 100%; line-height: 44px; }
.ipt :deep(.uni-input-placeholder) { line-height: 44px; }
.ipt.static { display: flex; align-items: center; color: var(--ink-1); }
.seg.mini { margin-top: 0; }
.btn-primary.wide { width: 100%; }

/* 可点选控件：执行人 / 单位 / 提醒时间 */
.people-picker { display: flex; gap: 8px; }
.person { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; padding: 10px; border-radius: 14px; background: var(--bg-deep); border: 1px solid var(--hairline); }
.person.on { border-color: var(--brand-coral); background: var(--brand-coral-tint); }
.person-avatar { flex-shrink: 0; font-size: 10px; color: #fff; background: var(--brand-coral); border-radius: 8px; padding: 2px 6px; }
.person-name { font-size: 12px; color: var(--ink-0); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.person-check { margin-left: auto; flex-shrink: 0; font-size: 12px; color: var(--brand-coral-deep); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.chip { font-size: 11px; color: var(--ink-2); padding: 5px 10px; border-radius: var(--r-pill); background: var(--bg-deep); border: 1px solid var(--hairline); }
.chip.on { color: #fff; background: linear-gradient(135deg, #E88A6E, var(--brand-coral-deep)); border-color: transparent; }

.record-line { display: flex; align-items: center; gap: 10px; padding: 12px 0; border-bottom: 1px solid var(--hairline); }
.r-date { font-size: 12px; color: var(--ink-1); }
.r-value { margin-left: auto; font-size: 13px; font-weight: 700; color: var(--ink-0); }
.r-ok { color: var(--success); font-size: 15px; }
.muted { font-size: 12px; color: var(--ink-3); text-align: center; padding: 20px 0; }
</style>
