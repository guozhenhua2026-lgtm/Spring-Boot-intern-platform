<template>
  <div class="tile-card" :class="`tone-${tone}`">
    <div class="tile-top">
      <p class="tile-label">{{ label }}</p>
      <span v-if="icon" class="tile-icon" aria-hidden="true">
        <el-icon><component :is="icon" /></el-icon>
      </span>
    </div>
    <p class="tile-value">
      <span v-if="prefix" class="tile-prefix">{{ prefix }}</span>
      <span class="tile-num">{{ formatted }}</span>
      <span v-if="suffix" class="tile-suffix">{{ suffix }}</span>
    </p>
    <p v-if="hint" class="tile-hint">{{ hint }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useCountUp } from '../../composables/useCountUp'

const props = defineProps({
  label: { type: String, required: true },
  value: { type: [Number, String], default: 0 },
  hint: { type: String, default: '' },
  prefix: { type: String, default: '' },
  suffix: { type: String, default: '' },
  decimals: { type: Number, default: 0 },
  icon: { type: [Object, Function], default: null },
  tone: { type: String, default: 'soft' } // soft | glass | plain
})

const target = computed(() => Number(props.value) || 0)
const display = useCountUp(target)

const formatted = computed(() =>
  display.value.toLocaleString('zh-CN', {
    minimumFractionDigits: props.decimals,
    maximumFractionDigits: props.decimals
  })
)
</script>

<style scoped>
.tile-card {
  --tile-ink: var(--brand-deep);
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 18px 15px;
  border-radius: var(--radius-md);
  min-width: 0;
}

.tone-soft {
  background: #ffffff;
  border: 1px solid var(--line);
}

.tone-glass {
  background: #ffffff;
  border: 1px solid var(--line);
}

.tone-plain {
  background: var(--surface-muted);
  border: 1px solid var(--line-soft);
}

.tile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tile-label {
  margin: 0;
  color: var(--text-hint);
  font-size: 11.5px;
  letter-spacing: 0.02em;
}

.tile-icon {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  color: var(--mint);
  background: #eef3e8;
  font-size: 14px;
}

.tile-value {
  display: flex;
  align-items: baseline;
  gap: 3px;
  margin: 0;
  color: var(--tile-ink);
  font-family: var(--font-display);
  font-variant-numeric: tabular-nums;
}

.tile-num {
  font-size: clamp(24px, 2.4vw, 30px);
  font-weight: 560;
  letter-spacing: -0.04em;
  line-height: 1.1;
}

.tile-prefix,
.tile-suffix {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-sub);
}

.tile-hint {
  margin: 0;
  color: var(--text-hint);
  font-size: 11.5px;
  line-height: 1.6;
}
</style>
