import { onBeforeUnmount, ref, watch } from 'vue'

/**
 * 数字滚动：从当前值缓动到目标值。
 * 减少动效偏好下直接落位，不做插值。
 */
export function useCountUp(source, { duration = 880 } = {}) {
  const display = ref(0)
  let frame = 0

  const reduced = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const run = (raw) => {
    cancelAnimationFrame(frame)
    const target = Number(raw)
    if (!Number.isFinite(target)) {
      display.value = 0
      return
    }
    if (reduced() || duration <= 0) {
      display.value = target
      return
    }
    const from = Number(display.value) || 0
    if (from === target) return
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      display.value = from + (target - from) * eased
      if (t < 1) frame = requestAnimationFrame(step)
      else display.value = target
    }
    frame = requestAnimationFrame(step)
  }

  watch(source, (value) => run(value), { immediate: true })
  onBeforeUnmount(() => cancelAnimationFrame(frame))

  return display
}
