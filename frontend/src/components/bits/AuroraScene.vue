<template>
  <div class="aurora" aria-hidden="true">
    <canvas ref="canvas" v-show="ready"></canvas>
    <span class="aurora-veil"></span>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 登录页 3D 背景：漂浮几何体 + 粒子尘埃 + 指针视差。
 * 与首页的"星球"区分开，这里是散的、慢的、有体积感的一团。
 */
const canvas = ref(null)
const ready = ref(false)
let disposed = false
let cleanup = null

onMounted(async () => {
  let THREE
  let renderer
  try {
    THREE = await import('three')
    if (disposed) return
    renderer = new THREE.WebGLRenderer({
      canvas: canvas.value,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power'
    })
  } catch {
    return
  }

  const host = canvas.value.parentElement
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60)
  camera.position.set(0, 0, 9)

  const field = new THREE.Group()
  field.position.x = 1.15
  scene.add(field)

  const disposables = []
  const track = (item) => {
    disposables.push(item)
    return item
  }

  /* —— 主体：低面数晶体 —— */
  const coreGeo = track(new THREE.IcosahedronGeometry(1.56, 0))
  const core = new THREE.Mesh(
    coreGeo,
    track(new THREE.MeshStandardMaterial({
      color: 0xeab183,
      metalness: 0.46,
      roughness: 0.3,
      flatShading: true
    }))
  )
  core.rotation.set(0.42, 0.2, 0.16)
  field.add(core)

  const shell = new THREE.Mesh(
    track(new THREE.IcosahedronGeometry(1.94, 1)),
    track(new THREE.MeshBasicMaterial({
      color: 0xa9d8b6,
      wireframe: true,
      transparent: true,
      opacity: 0.16
    }))
  )
  field.add(shell)

  /* —— 两条轨道 —— */
  const rings = []
  for (let i = 0; i < 2; i += 1) {
    const ring = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.5 + i * 0.42, 0.012, 8, 180)),
      track(new THREE.MeshBasicMaterial({
        color: i ? 0xf7cda2 : 0x9ed3ad,
        transparent: true,
        opacity: 0.42
      }))
    )
    ring.rotation.set(1.18 + i * 0.5, 0.1 + i * 0.4, i * 0.7)
    field.add(ring)
    rings.push(ring)
  }

  /* —— 漂浮的小几何体 —— */
  const shards = []
  const shardColors = [0xf3c497, 0xb8e3c2, 0x8fbfa3]
  for (let i = 0; i < 7; i += 1) {
    const mesh = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.1 + Math.random() * 0.07, 0)),
      track(new THREE.MeshStandardMaterial({
        color: shardColors[i % shardColors.length],
        metalness: 0.5,
        roughness: 0.28,
        flatShading: true
      }))
    )
    field.add(mesh)
    shards.push({
      mesh,
      radius: 2.2 + Math.random() * 2.1,
      tilt: Math.random() * Math.PI,
      speed: 0.12 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      bob: 0.2 + Math.random() * 0.5
    })
  }

  /* —— 粒子尘埃 —— */
  const count = 620
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i += 1) {
    const radius = 3.2 + Math.random() * 6.4
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.62
    positions[i * 3 + 2] = radius * Math.cos(phi) * 0.7
  }
  const dustGeo = track(new THREE.BufferGeometry())
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const dust = new THREE.Points(
    dustGeo,
    track(new THREE.PointsMaterial({
      color: 0xbfe0c4,
      size: 0.042,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }))
  )
  scene.add(dust)

  /* —— 灯光：暖面 + 薄荷边缘 —— */
  scene.add(new THREE.HemisphereLight(0xfff4de, 0x1a3a2c, 1.7))
  const key = new THREE.DirectionalLight(0xffe8c8, 2.4)
  key.position.set(-4, 5.5, 5)
  scene.add(key)
  const rim = new THREE.PointLight(0x8fd2a6, 16, 22)
  rim.position.set(4.5, -2.6, 3)
  scene.add(rim)

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false
  let frame = 0
  let last = 0
  let time = 0
  let pointerX = 0
  let pointerY = 0

  function draw(now) {
    frame = 0
    if (!visible || document.hidden) return
    const moving = !motion.matches
    if (moving && last) time += Math.min(now - last, 64) / 1000
    last = now

    field.rotation.y += moving ? 0.0018 : 0
    field.rotation.x = 0.06 + Math.sin(time * 0.32) * 0.05
    core.rotation.y = time * 0.12
    shell.rotation.y = -time * 0.07
    rings.forEach((ring, i) => {
      ring.rotation.z = i * 0.7 + time * (0.05 + i * 0.025)
    })

    shards.forEach((s) => {
      const angle = s.phase + time * s.speed
      s.mesh.position.set(
        Math.cos(angle) * s.radius,
        Math.sin(angle * 0.8 + s.phase) * s.bob,
        Math.sin(angle) * s.radius * 0.62
      )
      s.mesh.rotation.y = angle * 1.6
      s.mesh.rotation.x = s.tilt + angle * 0.4
    })

    dust.rotation.y = time * 0.02

    camera.position.x += (pointerX - camera.position.x) * 0.055
    camera.position.y += (pointerY - camera.position.y) * 0.055
    camera.lookAt(0, 0, 0)

    renderer.render(scene, camera)
    ready.value = true
    if (moving) frame = requestAnimationFrame(draw)
    else last = 0
  }

  const wake = () => {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(draw)
  }

  const resize = new ResizeObserver(() => {
    const width = host.clientWidth
    const height = host.clientHeight
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    wake()
  })

  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    wake()
  })

  function move(event) {
    if (motion.matches || event.pointerType === 'touch') return
    pointerX = (event.clientX / window.innerWidth - 0.5) * 1.1
    pointerY = (0.5 - event.clientY / window.innerHeight) * 0.8
    wake()
  }
  function reset() {
    pointerX = 0
    pointerY = 0
    wake()
  }

  resize.observe(host)
  view.observe(host)
  window.addEventListener('pointermove', move, { passive: true })
  window.addEventListener('pointerleave', reset)
  document.addEventListener('visibilitychange', wake)
  motion.addEventListener('change', wake)

  cleanup = () => {
    cancelAnimationFrame(frame)
    resize.disconnect()
    view.disconnect()
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerleave', reset)
    document.removeEventListener('visibilitychange', wake)
    motion.removeEventListener('change', wake)
    disposables.forEach((item) => item.dispose?.())
    renderer.dispose()
    renderer.forceContextLoss()
  }
})

onBeforeUnmount(() => {
  disposed = true
  cleanup?.()
})
</script>

<style scoped>
.aurora {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(60% 65% at 72% 58%, rgba(122, 173, 133, 0.3), transparent 68%),
    radial-gradient(40% 45% at 88% 22%, rgba(245, 172, 101, 0.16), transparent 70%);
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
}

/* 左上角压暗，保证标题对比度 */
.aurora-veil {
  position: absolute;
  inset: 0;
  background: linear-gradient(155deg, rgba(14, 42, 31, 0.92) 0%, rgba(14, 42, 31, 0.5) 40%, rgba(14, 42, 31, 0) 72%);
}

@media (max-width: 900px) {
  .aurora-veil {
    background: linear-gradient(100deg, rgba(14, 42, 31, 0.94) 0%, rgba(14, 42, 31, 0.45) 52%, rgba(14, 42, 31, 0) 100%);
  }
}
</style>
