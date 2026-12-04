<template>
  <span
    class="skeleton"
    :class="{ 'skeleton--dark': dark, 'skeleton--circle': circle }"
    :style="style"
    aria-hidden="true"
  />
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  width: { type: [String, Number], default: '100%' },
  height: { type: [String, Number], default: 14 },
  radius: { type: [String, Number], default: 8 },
  circle: { type: Boolean, default: false },
  dark: { type: Boolean, default: false }
})

// 数字、"12"、"12px"、"40%" 都接受，避免模板里写 height="11" 变成无效值
const px = (v) => {
  if (typeof v === 'number') return `${v}px`
  if (/^\d+(\.\d+)?$/.test(String(v))) return `${v}px`
  return v
}

const style = computed(() => ({
  width: px(props.width),
  height: px(props.height),
  borderRadius: props.circle ? '50%' : px(props.radius)
}))
</script>
