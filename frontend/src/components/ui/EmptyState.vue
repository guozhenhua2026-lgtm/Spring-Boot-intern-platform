<template>
  <div class="empty-state" role="status">
    <span class="empty-art" aria-hidden="true">
      <el-icon><component :is="icon || Box" /></el-icon>
    </span>
    <p class="empty-title">{{ title }}</p>
    <p v-if="description" class="empty-desc">{{ description }}</p>
    <div v-if="$slots.action" class="empty-action">
      <slot name="action" />
    </div>
  </div>
</template>

<script setup>
import { Box } from '@element-plus/icons-vue'

defineProps({
  icon: { type: [Object, Function], default: null },
  title: { type: String, default: '这里还是空的' },
  description: { type: String, default: '' }
})
</script>

<style scoped>
.empty-state {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 38px 20px 34px;
  text-align: center;
}

.empty-art {
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  margin-bottom: 6px;
  border-radius: 14px;
  color: var(--mint);
  background: var(--mint-soft);
  border: 1px solid var(--line);
  font-size: 24px;
}

.empty-title {
  margin: 0;
  color: var(--text-main);
  font-size: 14px;
  font-weight: 600;
}

.empty-desc {
  max-width: 30em;
  margin: 0;
  color: var(--text-hint);
  font-size: 12.5px;
  line-height: 1.8;
}

.empty-action {
  margin-top: 10px;
}
</style>
