<template>
  <div class="wave-field" aria-hidden="true"><canvas ref="canvas"></canvas></div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

// Based on the sampled lines and damped cursor springs in React Bits' Canvas Waves.
// https://github.com/DavidHDev/react-bits/blob/56458ec2/src/content/Backgrounds/Waves/Waves.jsx
// Project the lines into a landscape, with a fixed horizon and a finite entrance.
const canvas = ref(null)
let dispose

onMounted(() => {
  const surface = canvas.value
  const host = surface.parentElement.parentElement
  const ctx = surface.getContext('2d')
  if (!ctx) return
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, inside: false }
  const rows = 34
  const cols = 69
  let points = []
  let width = 0
  let height = 0
  let frame = 0
  let visible = false
  let elapsed = 0
  let lastFrame = 0

  function rebuild() {
    width = surface.clientWidth
    height = surface.clientHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    surface.width = Math.round(width * ratio)
    surface.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    points = Array.from({ length: rows }, (_, row) => {
      const depth = row / (rows - 1)
      return Array.from({ length: cols }, (_, col) => {
        const u = col / (cols - 1) * 1.3 - .15
        const ridge = Math.exp(-(((u - .69 + depth * .17) / .165) ** 2)) * .44
        const hill = Math.exp(-(((u - 1.01 - depth * .09) / .16) ** 2)) * .21
        const valley = .045 * Math.sin(u * 13 + depth * 4)
        const profile = (ridge + hill + valley) * (1 - depth * .64)
        return {
          x: width * (u + (u - .77) * depth * .28),
          y: height * (.62 + depth ** 1.35 * .69 - profile),
          offset: 0, speed: 0, phase: u * 9 + depth * 3
        }
      })
    })
    wake()
  }

  function draw(now) {
    frame = 0
    if (!visible || document.hidden || !width || !height) return
    const delta = lastFrame ? Math.min(32, now - lastFrame) : 16
    lastFrame = now
    elapsed = motion.matches ? 2400 : Math.min(2400, elapsed + delta)
    const entrance = (1 - elapsed / 2400) ** 2
    let moving = false
    ctx.clearRect(0, 0, width, height)
    const step = delta / 16.7
    for (const line of points) {
      for (const p of line) {
        if (motion.matches) {
          p.speed = 0
          p.offset = 0
        } else {
          const distance = pointer.inside ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : Infinity
          const force = Math.max(0, 1 - distance / 115)
          p.speed += ((pointer.vy + pointer.vx * .28) * .027 * force - p.offset * .024) * step
          p.speed *= .84 ** step
          p.offset = Math.max(-24, Math.min(24, p.offset + p.speed * step))
          moving ||= Math.abs(p.speed) + Math.abs(p.offset) > .07
        }
        p.screenY = p.y + p.offset + entrance * Math.sin(p.phase + elapsed * .0007) * height * .05
      }
    }
    pointer.vx *= .68 ** step
    pointer.vy *= .68 ** step

    // The foreground occludes the sun, as in a two-colour relief print.
    ctx.beginPath()
    points[0].forEach((p, i) => i ? ctx.lineTo(p.x, p.screenY) : ctx.moveTo(p.x, p.screenY))
    ctx.lineTo(points[0][cols - 1].x, height)
    ctx.lineTo(points[0][0].x, height)
    ctx.closePath()
    ctx.fillStyle = '#1a4938'
    ctx.fill()

    points.forEach((line, row) => {
      ctx.beginPath()
      line.forEach((p, i) => i ? ctx.lineTo(p.x, p.screenY) : ctx.moveTo(p.x, p.screenY))
      ctx.strokeStyle = row % 5 === 0 ? 'rgba(212,226,173,.86)' : 'rgba(185,211,157,.61)'
      ctx.lineWidth = row % 5 === 0 ? 1.35 : .85
      ctx.stroke()
    })
    ctx.beginPath()
    for (let col = 0; col < cols; col += 2) {
      points.forEach((line, row) => row ? ctx.lineTo(line[col].x, line[col].screenY) : ctx.moveTo(line[col].x, line[col].screenY))
    }
    ctx.strokeStyle = 'rgba(177,208,160,.28)'
    ctx.lineWidth = .75
    ctx.stroke()
    if (entrance || moving) frame = requestAnimationFrame(draw)
    else lastFrame = 0
  }

  function wake() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function follow(event) {
    if (motion.matches || event.pointerType === 'touch') return
    const rect = surface.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    pointer.vx = pointer.inside ? Math.max(-50, Math.min(50, x - pointer.x)) : 0
    pointer.vy = pointer.inside ? Math.max(-50, Math.min(50, y - pointer.y)) : 0
    Object.assign(pointer, { x, y, inside: true })
    wake()
  }
  function leave() { pointer.inside = false }
  const size = new ResizeObserver(rebuild)
  const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake() })
  size.observe(surface)
  view.observe(surface)
  host.addEventListener('pointermove', follow, { passive: true })
  host.addEventListener('pointerleave', leave)
  motion.addEventListener('change', wake)
  document.addEventListener('visibilitychange', wake)
  dispose = () => {
    cancelAnimationFrame(frame)
    size.disconnect()
    view.disconnect()
    host.removeEventListener('pointermove', follow)
    host.removeEventListener('pointerleave', leave)
    motion.removeEventListener('change', wake)
    document.removeEventListener('visibilitychange', wake)
  }
})
onBeforeUnmount(() => dispose?.())
</script>

<style scoped>
.wave-field {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(circle at 83% 40%, #f5ac65 0 min(6vw, 62px), transparent calc(min(6vw, 62px) + 1px)),
    linear-gradient(90deg, transparent 40%, rgba(140, 178, 120, .12)),
    radial-gradient(circle, rgba(213, 226, 179, .23) .85px, transparent 1px) 0 0 / 17px 17px;
}
canvas { display: block; width: 100%; height: 100%; }
</style>
