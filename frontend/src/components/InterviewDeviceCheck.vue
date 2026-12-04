<template>
  <section class="device-check" aria-label="面试设备检测">
    <div class="preview">
      <video ref="preview" v-show="picture" muted autoplay playsinline aria-label="摄像头检测画面" @playing="picture = !!preview?.videoWidth" />
      <span v-if="!picture">{{ cameraStatus }}</span>
    </div>
    <div>
      <h3>面试设备检测</h3>
      <p>请看一下取景画面，再对麦克风说一句话。</p>
      <p role="status">摄像头 · {{ picture ? '已收到画面' : cameraStatus }}</p>
      <label>输入设备
        <select v-model="selectedMic" :disabled="busy" @change="check">
          <option value="">系统默认麦克风</option>
          <option v-for="(mic, i) in microphones" :key="mic.deviceId" :value="mic.deviceId">{{ mic.label || '麦克风 ' + (i + 1) }}</option>
        </select>
      </label>
      <p role="status">麦克风 · {{ heard ? '已检测到声音' : micStatus }}</p>
      <button v-if="meterPaused" type="button" @click="resumeMeter">启用音量检测</button>
      <meter min="0" max="1" :value="volume" aria-label="麦克风实时音量" />
      <div class="actions">
        <el-button type="primary" :disabled="!micReady || busy" @click="enter(false)">
          {{ picture ? '进入视频面试' : '仅用语音进入' }}
        </el-button>
        <el-button :disabled="busy" @click="check">重新检测</el-button>
        <el-button text :disabled="busy" @click="enter(true)">使用文字回答</el-button>
        <el-button text @click="$emit('cancel')">取消检测</el-button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
defineProps({ busy: Boolean })
const emit = defineEmits(['enter', 'cancel'])
const preview = ref(null)
const picture = ref(false)
const heard = ref(false)
const volume = ref(0)
const micReady = ref(false)
const meterPaused = ref(false)
const microphones = ref([])
const selectedMic = ref('')
const cameraStatus = ref('')
const micStatus = ref('')
let epoch = 0, stream, context, frame

function release() {
  epoch++
  micReady.value = meterPaused.value = false
  cancelAnimationFrame(frame)
  context?.close().catch(() => {})
  context = null
  stream?.getTracks().forEach(track => track.stop())
  stream = null
  if (preview.value) preview.value.srcObject = null
}

function deviceError(error) {
  if (error.name === 'NotAllowedError') return '访问被拒绝，请检查本站的设备权限及系统隐私设置，然后重新检测'
  if (error.name === 'OverconstrainedError') return '所选设备已不可用，请切换输入设备'
  if (error.name === 'NotReadableError') return '设备启动失败，请检查硬件连接和占用设备的应用'
  if (error.name === 'NotFoundError') return '未找到设备，请连接后重新检测'
  return '设备不可用，请检查连接或关闭占用设备的应用'
}

async function refreshInputs() {
  const current = epoch
  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    if (current === epoch) microphones.value = devices.filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default')
  } catch { /* Some browsers only expose the default input. */ }
}

function resumeMeter() {
  context?.resume().catch(() => {})
}

async function check() {
  release()
  const current = epoch
  picture.value = heard.value = false
  volume.value = 0
  cameraStatus.value = micStatus.value = '等待设备授权'
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    cameraStatus.value = micStatus.value = '当前环境不支持音视频录制，可使用文字回答'
    return
  }
  stream = new MediaStream()
  // Request separately so a missing camera does not mask a working microphone.
  async function acquire(kind) {
    try {
      const constraints = kind === 'audio' && selectedMic.value ? { deviceId: { exact: selectedMic.value } } : true
      const device = await navigator.mediaDevices.getUserMedia({ [kind]: constraints })
      if (current !== epoch) {
        device.getTracks().forEach(track => track.stop())
        return
      }
      const [track] = device.getTracks()
      stream.addTrack(track)
      track.onended = () => {
        if (current !== epoch) return
        if (kind === 'video') {
          picture.value = false
          cameraStatus.value = '摄像头已断开'
        } else {
          cancelAnimationFrame(frame)
          heard.value = false
          micReady.value = false
          volume.value = 0
          micStatus.value = '麦克风已断开'
        }
      }
      if (kind === 'video') {
        cameraStatus.value = '等待摄像头画面'
        preview.value.srcObject = device
        await preview.value.play()
      } else {
        const updateMic = () => {
          if (current !== epoch) return
          micReady.value = track.readyState === 'live' && !track.muted
          heard.value = false
          micStatus.value = micReady.value ? '已连接，等待声音。请说话或切换输入设备' : '设备已静音或暂停，请检查输入设备'
        }
        track.onmute = track.onunmute = updateMic
        updateMic()
        refreshInputs()
        const AudioEngine = window.AudioContext || window.webkitAudioContext
        if (!AudioEngine) return
        context = new AudioEngine()
        const engine = context
        const updateMeter = () => { if (current === epoch) meterPaused.value = engine.state !== 'running' }
        engine.onstatechange = updateMeter
        updateMeter()
        const analyser = context.createAnalyser()
        context.createMediaStreamSource(device).connect(analyser)
        analyser.fftSize = 1024
        resumeMeter()
        const samples = new Float32Array(analyser.fftSize)
        function sample() {
          if (current !== epoch || track.readyState !== 'live') return
          analyser.getFloatTimeDomainData(samples)
          let power = 0
          for (const value of samples) power += value * value
          const rms = Math.sqrt(power / samples.length)
          volume.value = Math.min(1, rms * 7)
          if (!track.muted && rms > 0.001) heard.value = true
          frame = requestAnimationFrame(sample)
        }
        sample()
      }
    } catch (error) {
      if (epoch !== current) return
      if (kind === 'audio') micStatus.value = micReady.value ? '已连接，当前浏览器无法显示音量' : deviceError(error)
      else cameraStatus.value = deviceError(error)
    }
  }
  refreshInputs()
  await Promise.all([acquire('audio'), acquire('video')])
}

function enter(textOnly) {
  const checked = textOnly ? null : stream
  if (checked) {
    checked.getTracks().forEach(track => {
      track.onended = track.onmute = track.onunmute = null
      if (track.kind === 'video' && !picture.value) { checked.removeTrack(track); track.stop() }
    })
    stream = null // Transfer the checked tracks to the call.
  }
  release()
  emit('enter', checked)
}
onMounted(() => {
  navigator.mediaDevices?.addEventListener('devicechange', refreshInputs)
  check()
})
onBeforeUnmount(() => {
  navigator.mediaDevices?.removeEventListener('devicechange', refreshInputs)
  release()
})
</script>

<style scoped>
.device-check { padding: 20px; display: grid; grid-template-columns: minmax(160px,.9fr) minmax(220px,1.1fr); align-items: center; gap: 20px; }
.preview { position: relative; display: grid; place-items: center; aspect-ratio: 4/3; overflow: hidden; border-radius: 12px; background: #20382c; color: #e5ecdf; text-align: center; padding: 12px; }
.preview video { position: absolute; width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); }
h3 { margin: 0; }
p { font-size: 13px; line-height: 1.6; color: var(--text-sub); }
meter { width: 100%; accent-color: var(--brand); }
select { display: block; width: 100%; margin-top: 5px; padding: 7px; border: 1px solid var(--line); border-radius: 6px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.actions :deep(.el-button) { margin: 0; }
@media (max-width: 820px) { .device-check { grid-template-columns: 1fr; } .preview { max-height: 240px; width: 100%; } }
</style>
