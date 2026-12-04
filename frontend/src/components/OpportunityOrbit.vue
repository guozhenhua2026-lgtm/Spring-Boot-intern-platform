<template>
  <div class="orbit" ref="host" aria-hidden="true"><canvas ref="canvas" v-show="ready" /></div>
  <button v-if="ready && !reduced" class="orbit-control" type="button" :aria-pressed="paused" @click="paused = !paused">{{ paused ? '播放动效' : '暂停动效' }}</button>
</template>
<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
const canvas = ref(null), host = ref(null), ready = ref(false), paused = ref(false), reduced = ref(false)
let disposed = false, cleanup, refresh
watch(paused, () => refresh?.())
onMounted(async () => {
  let T, renderer
  try {
    T = await import('three')
    if (disposed) return
    renderer = new T.WebGLRenderer({canvas:canvas.value, alpha:true, antialias:true, powerPreference:'low-power'})
  } catch { return }
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, .1, 30)
  camera.position.z = 6
  const assembly = new T.Group()
  scene.add(assembly)
  function solid(geometry, color) {
    const mesh = new T.Mesh(geometry,new T.MeshStandardMaterial({color, metalness:.48, roughness:.27, flatShading:true}))
    assembly.add(mesh)
    return mesh
  }
  const core = solid(new T.IcosahedronGeometry(.71,0),0xf6ad68)
  core.rotation.z = .29
  for (let i=0;i<3;i++) {
    const band = solid(new T.TorusGeometry(1.05+i*.14,.023,10,96),[0xb0eabf,0xfcd29d,0x75b890][i])
    band.rotation.set(.7+i*.31,.1+i*.36,i*.89)
  }
  const satellite = solid(new T.OctahedronGeometry(.13),0xf8cc9e)
  satellite.position.set(1.23,.65,.4)
  const points = new Float32Array(240*3)
  for(let i=0;i<points.length;i+=3) {
    points[i]=(Math.random()-.5)*8
    points[i+1]=(Math.random()-.5)*4
    points[i+2]=(Math.random()-.5)*3
  }
  const field = new T.BufferGeometry()
  field.setAttribute('position',new T.BufferAttribute(points,3))
  scene.add(new T.Points(field,new T.PointsMaterial({color:0xb8dcbc,size:.017})))
  scene.add(new T.HemisphereLight(0xfff7de,0x40725e,2))
  const light = new T.DirectionalLight(0xfff4dc,3.5)
  light.position.set(-2,4,4)
  scene.add(light)
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const hero = host.value.parentElement
  let visible=false, frame=0, last=0, time=0, x=0, y=0
  function draw(now) {
    frame=0
    if(!visible || document.hidden) return
    const moving=!paused.value && !reduced.value
    if(moving && last) time+=Math.min(now-last,64)/1000
    last=now
    assembly.rotation.set(.2+Math.sin(time*.4)*.09,time*.17,-.22)
    assembly.position.y=Math.sin(time*.68)*.08
    camera.position.x+=(x-camera.position.x)*.09
    camera.position.y+=(y-camera.position.y)*.09
    camera.lookAt(0,0,0)
    renderer.render(scene,camera)
    ready.value=true
    if(moving) frame=requestAnimationFrame(draw)
  }
  refresh=()=>{
    cancelAnimationFrame(frame)
    last=0
    reduced.value=media.matches
    if(reduced.value) { x=y=0;camera.position.set(0,0,6) }
    frame=requestAnimationFrame(draw)
  }
  const resize = new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=host.value
    if(!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    refresh()
  })
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()})
  function move(e){
    if(paused.value || reduced.value) return
    const rect=hero.getBoundingClientRect()
    x=((e.clientX-rect.left)/rect.width-.5)*.6
    y=(.5-(e.clientY-rect.top)/rect.height)*.35
  }
  function reset(){x=y=0}
  resize.observe(host.value)
  observer.observe(host.value)
  hero.addEventListener('pointermove',move)
  hero.addEventListener('pointerleave',reset)
  document.addEventListener('visibilitychange',refresh)
  media.addEventListener('change',refresh)
  cleanup=()=>{
    cancelAnimationFrame(frame)
    resize.disconnect()
    observer.disconnect()
    hero.removeEventListener('pointermove',move)
    hero.removeEventListener('pointerleave',reset)
    document.removeEventListener('visibilitychange',refresh)
    media.removeEventListener('change',refresh)
    scene.traverse(node=>{node.geometry?.dispose();node.material?.dispose()})
    renderer.dispose()
    renderer.forceContextLoss()
  }
})
onBeforeUnmount(()=>{disposed=true;cleanup?.()})
</script>
<style scoped>
.orbit{position:absolute;inset:0 0 0 44%;pointer-events:none;background:radial-gradient(ellipse at 55% 50%,#73a57b70,transparent 66%)}
canvas{display:block;width:100%;height:100%}
.orbit-control{position:absolute;z-index:2;right:14px;bottom:12px;border:1px solid #bdd3b850;background:#183a2ee0;color:#e0ebdc;border-radius:99px;padding:6px 11px;font-size:11px;cursor:pointer}
@media(max-width:600px){.orbit{inset:0 -15% 22% 47%;opacity:.65}}
</style>
