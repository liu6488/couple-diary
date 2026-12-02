<template>
  <picker
    class="date-picker"
    mode="date"
    :value="value"
    :start="start"
    :end="end"
    @change="onChange"
  >
    <view class="dp-box">
      <text class="dp-value" :class="!value && 'ph'">{{ value || placeholder }}</text>
      <text class="dp-arrow">▾</text>
    </view>
  </picker>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    placeholder?: string;
    start?: string;
    end?: string;
  }>(),
  {
    modelValue: '',
    placeholder: '选择日期',
    start: '1900-01-01',
    end: '2099-12-31',
  },
);

const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

// 后端返回可能是 ISO 时间戳，统一只取日期部分
const value = computed(() => (props.modelValue ? String(props.modelValue).slice(0, 10) : ''));

function onChange(e: any) {
  emit('update:modelValue', e?.detail?.value || '');
}
</script>

<style scoped>
.date-picker { display: block; width: 100%; }
.dp-box {
  width: 100%;
  height: var(--dp-height, 36px);
  padding: 0 12px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--dp-bg, var(--surface-warm));
  border: 1px solid var(--dp-border, var(--hairline));
  border-radius: var(--dp-radius, 10px);
  font-size: 13px;
  color: var(--ink-0);
}
.dp-value { flex: 1; }
.dp-value.ph { color: var(--ink-3); }
.dp-arrow { color: var(--brand-coral); font-size: 12px; margin-left: 6px; }
</style>
