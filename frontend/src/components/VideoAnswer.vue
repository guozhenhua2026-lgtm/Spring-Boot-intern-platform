<template>
  <section class="call" aria-label="视频面试通话">
    <header class="call-top">
      <span class="room-live"><i /> 面试进行中</span>
      <span>摄像头画面仅在本页显示，录像随本轮回答暂存</span>
    </header>
    <div class="participants">
      <article class="participant interviewer">
        <div class="participant-bar">
          <span>AI 面试官 · {{ interviewerName }}</span>
          <span class="participant-status" :class="{ speaking }">{{ speaking ? '正在提问' : '在线' }}</span>
        </div>
        <div class="portrait-stage">
          <div class="portrait" :class="{ speaking }" aria-hidden="true">
            <div class="portrait-neck" /><div class="portrait-hair" /><div class="portrait-face">
              <i class="eye left" /><i class="eye right" /><i class="nose" /><i class="mouth" />
            </div><div class="portrait-shirt" />
          </div>
          <span class="voice-wave" :class="{ active: speaking }"><i /><i /><i /><i /><i /></span>
        </div>
        <div class="participant-caption"><span class="avatar-initial">林</span><span><b>{{ interviewerName }}</b><small>招聘面试官</small></span></div>
      </article>
      <article class="participant candidate" :class="{ focused: recording }">
        <div class="participant-bar">
          <span>你 · 候选人</span>
          <span v-if="recording" class="recording-status"><i /> 正在回答 · {{ seconds }} 秒</span>
          <span v-else class="participant-status">{{ connected && cameraOn ? '摄像头已接通' : '摄像头未开启' }}</span>
        </div>
        <video v-show="connected && cameraOn" ref="preview" autoplay muted playsinline aria-label="你的实时面试画面" />
        <div v-if="!connected || !cameraOn" class="camera-placeholder">
          <span class="avatar-initial">你</span><span>{{ connected ? '摄像头已关闭' : '等待接通摄像头' }}</span>
        </div>
        <div class="participant-caption"><span class="avatar-initial you">你</span><span><b>候选人</b><small>{{ micOn ? '麦克风已开启' : '麦克风已静音' }}</small></span></div>
        <video v-if="clip && !recording" class="round-playback" :src="clip" controls playsinline aria-label="本轮回答回放" />
      </article>
    </div>
    <div class="question-bar">
      <span class="avatar-initial interviewer-avatar">林</span>
      <div><small>{{ speaking ? '林老师正在说' : '林老师' }}</small><p>{{ question }}</p></div>
      <button v-if="speaking" class="replay-question" type="button" @click="skipReading">跳过朗读</button>
      <button v-else class="replay-question" type="button" :disabled="busy" @click="replay(question)">重听问题</button>
    </div>
    <div class="call-toolbar">
      <button class="tool" type="button" :disabled="busy" @click="toggleCamera"><span>{{ cameraOn ? '◉' : '⊘' }}</span>{{ cameraOn ? '关闭摄像头' : '开启摄像头' }}</button>
      <button class="tool" type="button" :disabled="busy" @click="toggleMic"><span>{{ micOn ? '◖' : '⊘' }}</span>{{ micOn ? '麦克风静音' : '开启麦克风' }}</button>
      <button v-if="recording" class="answer-call stop-call" type="button" @click="stop">结束回答 · {{ seconds }} 秒</button>
      <button v-else-if="saving" class="tool" type="button" disabled>正在整理回答…</button>
      <button v-else-if="answer.trim()" class="answer-call" type="button" :disabled="busy || speaking || submitting" @click="emit('continue')">
        {{ submitting ? (finalRound ? '正在生成面试报告…' : '面试官正在准备下一问…') : '重新提交本轮回答' }}
      </button>
      <button v-else class="answer-call" type="button" :disabled="busy || speaking" @click="record">
        <span class="record-dot" /> {{ clip ? '重新录制回答' : '开始回答' }}
      </button>
    </div>
    <div v-if="notice" class="call-notice" role="status">{{ notice }}</div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { createInterviewTranscriber } from './interviewTranscription'

defineProps({
  question: { type: String, default: '' },
  finalRound: Boolean,
  submitting: Boolean
})
const answer = defineModel('answer', { type: String, default: '' })
const clip = defineModel('clip', { type: String, default: '' })
const emit = defineEmits(['busy', 'speaking', 'answer-ready', 'continue'])
const preview = ref(null)
const connected = ref(false)
const cameraOn = ref(true)
const micOn = ref(true)
const recording = ref(false)
const saving = ref(false)
const speaking = ref(false)
const notice = ref('')
const seconds = ref(0)
const busy = computed(() => recording.value || saving.value)
const interviewerName = '林老师'
let stream, recorder, timer, transcriber
let generation = 0
const connecting = ref(false)

defineExpose({ attachStream, disconnect, replay })

function attachStream(acquired) {
  stream = acquired
  cameraOn.value = acquired.getVideoTracks().some(track => track.readyState === 'live')
  preview.value.srcObject = stream
  preview.value.play().catch(() => {})
  connected.value = true
  stream.getTracks().forEach(track => { track.onended = disconnect })
  notice.value = cameraOn.value ? '' : '已接通麦克风，可用语音回答。'
}

async function connect() {
  if (connected.value) return true
  if (connecting.value) return false
  const session = generation
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    notice.value = '当前浏览器不支持视频通话，可退出并在设备检测时选择文字模式。'
    return false
  }
  try {
    connecting.value = true
    let acquired
    try {
      acquired = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 960 }, height: { ideal: 540 } }, audio: true
      })
    } catch {
      if (session !== generation) return false
      acquired = await navigator.mediaDevices.getUserMedia({ audio: true })
    }
    if (session !== generation) {
      acquired.getTracks().forEach(track => track.stop())
      return false
    }
    attachStream(acquired)
    stream.getAudioTracks().forEach(track => { track.enabled = micOn.value })
    return true
  } catch {
    if (session === generation) notice.value = '未接通麦克风。请检查浏览器的麦克风权限后重试。'
    return false
  } finally {
    if (generation === session) connecting.value = false
  }
}
function stopTracks() {
  clearInterval(timer)
  stream?.getTracks().forEach(track => { track.onended = null; track.stop() })
  stream = null
  if (preview.value) preview.value.srcObject = null
  connected.value = false
}
function disconnect() {
  generation++
  connecting.value = false
  skipReading()
  speaking.value = false
  emit('speaking', false)
  if (recorder?.state === 'recording') {
    recorder.onstop = recorder.ondataavailable = recorder.onerror = null
    recorder.stop()
  }
  transcriber?.dispose()
  transcriber = null
  stopTracks()
  recording.value = false
  saving.value = false
  micOn.value = true
  cameraOn.value = true
  notice.value = ''
  emit('busy', false)
}
function toggleCamera() {
  if (!connected.value) { connect(); return }
  if (!stream.getVideoTracks().length) { notice.value = '当前只有麦克风可用，可继续用语音回答。'; return }
  cameraOn.value = !cameraOn.value
  stream?.getVideoTracks().forEach(track => { track.enabled = cameraOn.value })
}
function toggleMic() {
  micOn.value = !micOn.value
  stream?.getAudioTracks().forEach(track => { track.enabled = micOn.value })
}
function setBusy(value) {
  recording.value = value && !saving.value
  emit('busy', value)
}
async function record() {
  if (busy.value || connecting.value) return
  const session = generation
  notice.value = ''
  if (!connected.value) {
    const ready = await connect()
    if (!ready) return
  }
  if (!micOn.value) {
    notice.value = '请先开启麦克风，再开始回答。'
    return
  }
  try {
    const formats = stream.getVideoTracks().length ? ['video/webm;codecs=vp8,opus', 'video/mp4'] : ['audio/webm;codecs=opus', 'audio/mp4']
    const supported = formats.find(type => MediaRecorder.isTypeSupported(type))
    recorder = new MediaRecorder(stream, { ...(supported ? { mimeType: supported } : {}), videoBitsPerSecond: 700000 })
    const chunks = []
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
    recorder.onerror = () => { notice.value = '录像暂时中断，请再次尝试回答。'; stop() }
    recorder.onstop = async () => {
      saving.value = true
      emit('busy', true)
      if (session !== generation) return
      let recognized = ''
      if (chunks.length) {
        const blob = new Blob(chunks, { type: recorder.mimeType })
        clip.value = URL.createObjectURL(blob)
        try {
          transcriber ??= createInterviewTranscriber()
          await transcriber.transcribe(blob, text => {
            recognized = text.trim().slice(0, 4000)
          }, message => { if (session === generation) notice.value = message })
          if (session !== generation) return
          notice.value = recognized ? '' : '没有听清本轮回答，请检查麦克风后重新录制。'
        } catch {
          if (session !== generation) return
          transcriber?.dispose()
          transcriber = null
          recognized = ''
          notice.value = '语音处理失败，请重新录制本轮回答。'
        }
      } else notice.value = '没有录到声音，请检查麦克风后重试。'
      if (session !== generation) return
      saving.value = false
      setBusy(false)
      emit('answer-ready', recognized)
    }
    recorder.start(1000)
    setBusy(true)
    seconds.value = 0
    const started = Date.now()
    timer = setInterval(() => {
      seconds.value = Math.floor((Date.now() - started) / 1000)
      if (seconds.value >= 180) stop()
    }, 500)

  } catch {
    notice.value = '录像启动失败。请检查设备后重试。'
    setBusy(false)
  }
}
function stop() {
  if (recorder?.state === 'recording') {
    saving.value = true
    recording.value = false
    clearInterval(timer)
    emit('busy', true)
    recorder.stop()
  }
}
let reading = null
function skipReading() {
  reading = null
  window.speechSynthesis?.cancel()
  speaking.value = false
  emit('speaking', false)
}
function replay(text) {
  if (!window.speechSynthesis) return false
  skipReading()
  const utterance = new SpeechSynthesisUtterance(text)
  reading = utterance
  speaking.value = true
  emit('speaking', true)
  utterance.lang = 'zh-CN'
  utterance.rate = 0.94
  utterance.onend = utterance.onerror = () => {
    if (reading !== utterance) return
    reading = null
    speaking.value = false
    emit('speaking', false)
  }
  window.speechSynthesis.speak(utterance)
  return true
}
onBeforeUnmount(() => {
  window.speechSynthesis?.cancel()
  disconnect()
})
</script>

<style scoped>
.call { overflow: hidden; border-radius: 18px; color: #eef4f6; background: #172126; box-shadow: 0 18px 54px #14212620; }
.call-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 18px; color: #aab8be; background: #202d33; font-size: 12px; }
.room-live, .participant-status, .recording-status { display: inline-flex; align-items: center; gap: 8px; }
.room-live { color: #e5eff1; }
.room-live i, .recording-status i { width: 7px; height: 7px; border-radius: 50%; background: #70c98e; box-shadow: 0 0 0 4px #70c98e22; }
.participants { display: grid; grid-template-columns: 0.9fr 1.1fr; gap: 10px; padding: 12px; }
.participant { position: relative; min-width: 0; overflow: hidden; aspect-ratio: 1.3 / 1; border: 1px solid #3b484e; border-radius: 12px; background: #25333a; transition: border-color .2s, box-shadow .2s; }
.participant.focused { border-color: #79d79a; box-shadow: 0 0 0 2px #79d79a40; }
.participant-bar { position: absolute; z-index: 2; inset: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px 12px; color: #f0f3f5; background: linear-gradient(#11191dcc, transparent); font-size: 12px; }
.participant-status { color: #bfccd0; }
.recording-status { color: #ffc4c1; }
.recording-status i { background: #f07167; box-shadow: 0 0 0 4px #f0716722; }
.candidate > video:not(.round-playback) { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); background: #25333a; }
.camera-placeholder { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; gap: 10px; color: #c6d0d3; }
.avatar-initial { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; color: #fff; background: #718f94; font-weight: 600; }
.camera-placeholder .avatar-initial { width: 58px; height: 58px; font-size: 22px; background: #526b73; }
.participant-caption { position: absolute; z-index: 2; inset: auto 0 0; display: flex; align-items: center; gap: 9px; padding: 28px 12px 11px; background: linear-gradient(transparent,#11191ddd); }
.participant-caption span:last-child { display: grid; gap: 3px; font-size: 12px; }
.participant-caption small { color: #c0cccf; font-size: 11px; }
.avatar-initial.you { background: #557b9c; }
.portrait-stage { position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; background: radial-gradient(ellipse at 50% 30%,#718991,#43565d 69%,#34444a); }
.portrait { position: relative; width: 43%; height: 78%; min-width: 112px; max-width: 206px; border-radius: 46% 46% 12% 12%; background: linear-gradient(110deg,#71969b,#4b6f75 72%,#395c62); box-shadow: 0 10px 30px #16252b45; }
.portrait-shirt { position: absolute; inset: 0 2% -5%; border-radius: 46% 46% 12% 12%; background: linear-gradient(105deg,#6e9a98,#477174 70%,#3f636a); }
.portrait-neck { position: absolute; z-index: 1; top: 36%; left: 39%; width: 23%; height: 24%; border-radius: 10px; background: #ddaa8d; }
.portrait-hair { position: absolute; z-index: 2; top: 5%; left: 23%; width: 55%; height: 46%; border-radius: 48% 48% 38% 42%; background: #342b2b; }
.portrait-face { position: absolute; z-index: 3; top: 10%; left: 30%; width: 40%; height: 41%; border-radius: 45% 45% 48% 48%; background: linear-gradient(100deg,#f2c6a9,#dca98c); box-shadow: inset -7px 0 0 #bc886f27; }
.portrait-face .eye { position: absolute; top: 44%; width: 3px; height: 3px; border-radius: 50%; background: #42302c; }
.portrait-face .eye.left { left: 27%; }
.portrait-face .eye.right { right: 27%; }
.portrait-face .nose { position: absolute; top: 47%; left: 48%; width: 4px; height: 8px; border-radius: 50%; border-right: 1px solid #bb896e; }
.portrait-face .mouth { position: absolute; bottom: 19%; left: 43%; width: 15%; height: 3px; border-radius: 50%; background: #955e58; transition: all .12s; }
.portrait.speaking .portrait-face .mouth { height: 8px; bottom: 16%; }
.portrait.speaking { animation: listening 1.8s ease-in-out infinite; }
.voice-wave { position: absolute; right: 14px; bottom: 62px; display: flex; align-items: center; gap: 3px; height: 19px; }
.voice-wave i { width: 2px; height: 4px; border-radius: 4px; background: #a4c9c3; }
.voice-wave.active i { animation: voice .55s ease-in-out infinite alternate; }
.voice-wave.active i:nth-child(2n) { animation-delay: .14s; }
.voice-wave.active i:nth-child(3n) { animation-delay: .27s; }
.question-bar { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; padding: 0 18px 15px; }
.interviewer-avatar { background: #9a765f; }
.question-bar small { color: #aebfc2; font-size: 11px; }
.question-bar p { margin: 4px 0 0; color: #f3f6f5; font-size: 14px; line-height: 1.6; }
.replay-question { border: 1px solid #48575d; border-radius: 8px; padding: 8px 11px; color: #e7edef; background: #2b383e; cursor: pointer; }
.replay-question:disabled { cursor: not-allowed; opacity: .5; }
@keyframes voice { to { height: 17px; } }
@keyframes listening { 50% { transform: translateY(-2px); } }
.call-toolbar { display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; padding: 14px; border-top: 1px solid #354247; background: #202d33; }
.tool, .answer-call { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 42px; padding: 0 13px; border: 1px solid #48575d; border-radius: 9px; color: #e7edef; background: #2b383e; font: inherit; font-size: 12px; cursor: pointer; transition: background .18s, border-color .18s; }
.tool:hover { background: #35454b; border-color: #617177; }
.tool:disabled, .answer-call:disabled { cursor: not-allowed; opacity: .5; }
.tool > span { font-size: 17px; }
.answer-call { border-color: #63b77e; color: white; background: #387d55; font-weight: 600; }
.answer-call:hover { border-color: #83daa0; background: #469365; }
.stop-call { border-color: #bb625b; background: #a84742; }
.record-dot { width: 8px; height: 8px; border-radius: 50%; background: #f07370; box-shadow: 0 0 0 4px #f0737022; }
.transcribe-toggle { color: #c5d0d3; font-size: 12px; }
.transcribe-toggle input { margin-right: 6px; accent-color: #75c991; }
.call-notice { padding: 0 18px 12px; color: #edc6a5; font-size: 12px; }
@media (max-width: 600px) {
  .call-top { align-items: flex-start; flex-direction: column; }
  .participants { grid-template-columns: 1fr; }
  .participant { aspect-ratio: 1.5 / 1; }
  .participants .interviewer { max-height: 190px; aspect-ratio: 2 / 1; }
  .call-toolbar { gap: 7px; padding: 11px 7px; }
  .tool, .answer-call { gap: 5px; min-height: 38px; padding: 0 9px; font-size: 11px; }
  .question-bar { grid-template-columns: auto 1fr; padding: 0 12px 14px; }
  .replay-question { grid-column: 2; justify-self: start; }
}
@media (prefers-reduced-motion: reduce) { .portrait, .voice-wave i { animation: none !important; } }
</style>
