<template>
  <div class="async-state">
    <!-- 加载中：按版式给骨架，而不是盖一层灰 -->
    <div v-if="loading" class="state-skeleton" :class="`is-${variant}`" aria-busy="true" aria-live="polite">
      <div v-for="i in rows" :key="i" class="sk-item">
        <SkeletonBox width="42%" height="11" />
        <SkeletonBox width="78%" height="18" style="margin-top: 10px" />
        <SkeletonBox width="58%" height="11" style="margin-top: 10px" />
        <div class="sk-foot">
          <SkeletonBox width="72px" height="11" />
          <SkeletonBox width="58px" height="28" radius="8" />
        </div>
      </div>
    </div>

    <!-- 出错：给一条能自救的路 -->
    <div v-else-if="error" class="state-block" role="alert">
      <span class="state-art state-art--warn" aria-hidden="true">
        <el-icon><WarningFilled /></el-icon>
      </span>
      <p class="state-title">{{ errorTitle }}</p>
      <p class="state-desc">
        {{ typeof error === 'string' ? error : '数据没能取回来，可能是网络抖动或服务暂时不可用。' }}
      </p>
      <el-button plain class="state-action" @click="$emit('retry')">重新加载</el-button>
    </div>

    <slot v-else-if="!empty" />

    <slot v-else name="empty">
      <div class="state-block" role="status">
        <span class="state-art" aria-hidden="true">
          <el-icon><component :is="emptyIcon || Box" /></el-icon>
        </span>
        <p class="state-title">{{ emptyTitle }}</p>
        <p v-if="emptyDesc" class="state-desc">{{ emptyDesc }}</p>
        <div v-if="$slots['empty-action']" class="state-action">
          <slot name="empty-action" />
        </div>
      </div>
    </slot>
  </div>
</template>

<script setup>
import { Box, WarningFilled } from '@element-plus/icons-vue'
import SkeletonBox from './SkeletonBox.vue'

defineProps({
  loading: { type: Boolean, default: false },
  error: { type: [Boolean, String], default: false },
  empty: { type: Boolean, default: false },
  emptyIcon: { type: [Object, Function], default: null },
  emptyTitle: { type: String, default: '这里还是空的' },
  emptyDesc: { type: String, default: '' },
  errorTitle: { type: String, default: '没能加载出来' },
  variant: { type: String, default: 'list' }, // list | grid | table
  rows: { type: Number, default: 3 }
})

defineEmits(['retry'])
</script>

<style scoped>
.async-state {
  min-width: 0;
}

.state-skeleton.is-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 12px;
}

.state-skeleton.is-list {
  display: grid;
  gap: 10px;
}

.sk-item {
  padding: 18px 20px;
  border-radius: var(--radius-md);
  background: #ffffff;
  border: 1px solid var(--line);
}

.sk-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
}

.state-block {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 40px 20px 36px;
  text-align: center;
}

.state-art {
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

.state-art--warn {
  color: #9a6024;
  background: #fdf3e2;
  border-color: #ecd9b8;
}

.state-title {
  margin: 0;
  color: var(--text-main);
  font-size: 14px;
  font-weight: 600;
}

.state-desc {
  max-width: 32em;
  margin: 0;
  color: var(--text-hint);
  font-size: 12.5px;
  line-height: 1.8;
}

.state-action {
  margin-top: 10px;
}
</style>
