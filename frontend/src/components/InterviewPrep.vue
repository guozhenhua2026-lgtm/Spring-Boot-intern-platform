<template>
  <Teleport to="body" :disabled="!report || checking"><section class="interview" :class="{ expanded: report && !checking, reviewing: report && !checking }" aria-label="AI 视频面试">
    <header class="interview-head">
      <div><span class="eyebrow">视频面试</span><h2>{{ report ? jobTitle + ' · 面试报告' : '实习岗位一面' }}</h2></div>
      <el-button v-if="(guide && !report) || loading" type="danger" plain size="small" @click="leave">退出面试</el-button>
      <el-button v-if="report && !checking" @click="leave">返回岗位</el-button><span v-if="guide" class="mode">{{ guide.source === 'BANK' && !report ? '题库抽题' : (report || guide).source === 'LLM' ? 'AI 面试官' : '练习模式' }}</span>
    </header>
    <VideoAnswer
      ref="callView"
      v-show="guide && !report && !textOnly && !checking"
      :question="round?.question || ''"
      :answer="round?.answer || ''"
      :clip="round?.clip || ''"
      :final-round="rounds.length === guide?.total"
      :submitting="loading"
      @update:answer="setAnswer"
      @update:clip="setClip"
      @busy="busy = $event"
      @speaking="speaking = $event"
      @answer-ready="acceptRecording"
      @continue="submit"
    />
    <InterviewDeviceCheck v-if="checking" :busy="loading" @enter="start" @cancel="cancelCheck" />
    <div v-else-if="!guide" class="lobby">
      <p>本场共 10 轮。匹配到岗位考点时，第 3、6、8 轮从八股题库抽题，面试官会结合你的回答继续追问。</p>
      <p class="privacy">摄像头画面仅在本页显示，录像留在当前页面。普通话录音在本机转写，首次使用需加载约 42 MB 的中文模型。每轮结束后自动提交识别到的口述内容，最后一轮结束后生成报告。</p>
      <label><input type="checkbox" v-model="useResume"> 本场允许将一段已保存的项目经历或一项技能发给 DeepSeek，用于面试提问</label>
      <el-button type="primary" @click="openCheck">检查设备，准备面试</el-button>
      <details v-if="saved.length"><summary>已保存的报告（{{ saved.length }}）</summary>
        <p v-for="entry in saved" :key="entry.id"><button type="button" @click="viewReport(entry)">{{ entry.generated }} · 场次 {{ entry.id.slice(0,8) }} · {{ entry.rounds.length }} 题 · 查看报告</button></p>
      </details>
    </div>
    <template v-else-if="!report">
      <div class="stage-strip">
        <span>第 {{ rounds.length }} 轮，共 {{ guide.total }} 轮</span><span>{{ round.stage }}</span>
        <div class="progress" aria-hidden="true"><i v-for="n in guide.total" :key="n" :class="{ active: n <= rounds.length }" /></div>
      </div>
      <div v-if="textOnly" class="reply-area">
        <h3 v-if="textOnly">{{ round.question }}</h3>
        <label for="interview-answer">你的回答</label>
        <textarea id="interview-answer" :value="round.answer" :disabled="loading || busy"
          maxlength="4000" rows="2" placeholder="语音转写后可校对，也可以直接输入回答。" @input="setAnswer($event.target.value)" />
        <el-button v-if="textOnly" type="primary" :loading="loading" :disabled="!round.answer.trim()" @click="submit">提交回答</el-button>
      </div>
      <details v-if="rounds.length > 1" class="conversation">
        <summary>回看此前的对话</summary>
        <div v-for="(item, i) in rounds.slice(0, -1)" :key="i">
          <h4>第 {{ i + 1 }} 轮 · {{ item.stage }}</h4><p class="interviewer-line">林老师　{{ item.question }}</p>
          <p class="candidate-line">我　{{ item.answer }}</p>
          <video v-if="item.clip" :src="item.clip" controls playsinline :aria-label="'第 ' + (i + 1) + ' 轮回答回放'" />
        </div>
      </details>
    </template>
    <template v-else>
      <div class="report-actions">
        <el-button @click="downloadReport">下载独立报告</el-button>
        <router-link to="/reports">全部面试报告</router-link>
        <el-button type="primary" :disabled="alreadySaved" @click="saveReport">{{ alreadySaved ? '报告已保存' : '保存报告到本机' }}</el-button>
        <el-button @click="repeatQuestions">按本场原题复练</el-button>
      </div>
      <div ref="printArea" class="report-document">
      <h2>{{ identity.company || company }} · {{ identity.jobTitle || jobTitle }}</h2>
      <p>场次编号　{{ identity.id }}</p>
      <p v-if="identity.started">开始时间　{{ identity.started }} · {{ identity.mode }}</p>
      <p v-if="identity.parent">原题复练 · 来源场次 {{ identity.parent }}</p>
      <InterviewDimensions :rounds="rounds" :tags="reportTags" :job-title="jobTitle" :generated="generated" />
      <div class="report-top">
        <span class="report-check">✓</span>
        <div><strong>面试已结束</strong><p>{{ report.summary }}</p></div>
      </div>
      <p v-if="report.closing" class="closing">{{ report.closing }}</p>
      <article v-for="(item, i) in report.feedback" :key="i" class="review-round">
        <p class="round-label">第 {{ i + 1 }} 轮 · {{ rounds[i].stage }}</p>
        <h3>{{ rounds[i].question }}</h3>
        <blockquote>“{{ item.evidence }}”</blockquote>
        <dl><dt>面试官反馈</dt><dd>{{ item.gap }}</dd><dt>再练一次</dt><dd>{{ item.nextStep }}</dd></dl>
        <details><summary>回顾我的回答</summary><p class="candidate-line">{{ rounds[i].answer }}</p>
          <video v-if="rounds[i].clip" :src="rounds[i].clip" controls playsinline aria-label="面试录像回放" />
        </details>
      </article>
      </div><el-button @click="openCheck">开始新题面试</el-button>
    </template>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section></Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { chooseInterviewQuestion } from './interviewQuestions'
import { drawBankTurn } from './interviewBank'
import { userStore } from '../store/user'
import { useRoute } from 'vue-router'
import { aiApi } from '../api'
import VideoAnswer from './VideoAnswer.vue'
import InterviewDeviceCheck from './InterviewDeviceCheck.vue'

import InterviewDimensions from './InterviewDimensions.vue'

const props = defineProps({ jobId: { type: Number, required: true }, jobTitle: String, company: String, description: String, tags: Array })
const generated = ref('')
const callView = ref(null)
const guide = ref(null)
const rounds = ref([])
const report = ref(null)
const round = computed(() => rounds.value.at(-1))
const busy = ref(false)
const speaking = ref(false)
const loading = ref(false)
const error = ref('')
const checking = ref(false)
const useResume = ref(false)
const textOnly = ref(false)
const owner = userStore.user?.id ?? userStore.user?.userId ?? userStore.user?.username
const storageKey = 'interview:' + owner + ':' + props.jobId
function readList(suffix) {
  try {
    const list = JSON.parse(localStorage.getItem(storageKey + suffix))
    return Array.isArray(list) ? list : []
  } catch { return [] }
}
const saved = ref(readList(':reports'))
const reportTags = ref(props.tags)
const recent = readList(':questions')
const printArea = ref(null)
const identity = ref({})
const alreadySaved = ref(false)
function downloadReport() {
  const doc = document.implementation.createHTMLDocument('面试报告 · ' + (identity.value.jobTitle || props.jobTitle))
  doc.documentElement.lang = 'zh-CN'
  const charset = doc.createElement('meta')
  charset.setAttribute('charset','utf-8')
  doc.head.prepend(charset)
  const content = printArea.value.cloneNode(true)
  content.querySelectorAll('video').forEach(video => video.remove())
  content.querySelectorAll('details').forEach(details => details.open = true)
  const style = doc.createElement('style')
  style.textContent = 'body{max-width:850px;margin:auto;padding:32px;font:16px/1.65 system-ui,sans-serif;color:#21372c;overflow-wrap:anywhere}svg{width:min(100%,400px)}article,section{border-top:1px solid #ccd9d1;padding:14px 0}dt,b{font-weight:650}dd{margin-left:0}blockquote{margin-left:0;padding-left:12px;border-left:3px solid #79a28a}p,dd{white-space:pre-wrap}'
  doc.head.append(style)
  doc.body.append(content)
  const url = URL.createObjectURL(new Blob(['<!doctype html>',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = [identity.value.company || props.company,identity.value.jobTitle || props.jobTitle,generated.value,identity.value.id].join('_').replace(/[<>:"/\\|?*]/g,'-') + '.html'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
let repeatSet = null
function saveReport() {
  if (alreadySaved.value) return
  const entry = { ...identity.value, generated: generated.value, review: report.value, tags: reportTags.value,
    rounds: rounds.value.map(({ question, stage, answer, questionId, bankTopic }) => ({ question, stage, answer, questionId, bankTopic })) }
  try {
    const updated = [entry, ...readList(':reports')]
    localStorage.setItem(storageKey + ':reports', JSON.stringify(updated))
    saved.value = updated
    alreadySaved.value = true
    error.value = ''
  } catch { error.value = '本机存储不可用，报告尚未保存。' }
}
function viewReport(entry) {
  identity.value = entry
  rounds.value = entry.rounds.map(item => ({ ...item, clip: '' }))
  report.value = entry.review
  reportTags.value = entry.tags
  guide.value = { source: entry.review.source, total: entry.rounds.length }
  generated.value = entry.generated
  alreadySaved.value = true
}
function repeatQuestions() {
  openCheck()
  repeatSet = rounds.value.map(({ question, stage, questionId, bankTopic }) => ({ question, stage, questionId, bankTopic, total: rounds.value.length, source: questionId ? 'BANK' : guide.value.source }))
}
function remember(turn, index) {
  if (repeatSet) return turn
  const chosen = chooseInterviewQuestion(turn, recent, props.jobTitle, props.tags?.[0], props.description, index)
  recent.push(chosen.question)
  if (recent.length > 96) recent.shift()
  try { localStorage.setItem(storageKey + ':questions', JSON.stringify(recent)) } catch { /* keep in memory */ }
  return chosen
}
function openCheck() {
  repeatSet = null
  error.value = ''
  checking.value = true
}
function cancelCheck() {
  session++
  callView.value?.disconnect()
  checking.value = loading.value = false
  error.value = ''
}
let session = 0
function leave() {
  session++
  checking.value = textOnly.value = false
  callView.value?.disconnect()
  clearClips()
  rounds.value = []
  guide.value = report.value = null
  error.value = ''
  loading.value = busy.value = speaking.value = false
}

function clearClips() {
  rounds.value.forEach(item => { if (item.clip) URL.revokeObjectURL(item.clip) })
}
function setAnswer(value) {
  if (round.value) round.value.answer = value
}
function setClip(value) {
  if (!round.value) { URL.revokeObjectURL(value); return }
  if (round.value.clip) URL.revokeObjectURL(round.value.clip)
  round.value.clip = value
}
function acceptRecording(text) {
  if (!round.value || !text.trim()) return
  setAnswer(text)
  submit()
}
async function start(stream) {
  if (loading.value) return
  const current = ++session
  loading.value = true
  error.value = ''
  try {
    textOnly.value = !stream
    if (stream) callView.value.attachStream(stream)
    const turn = repeatSet?.[0] || await aiApi.interviewTurn(props.jobId, [], useResume.value)
    useResume.value = false
    if (session !== current) return
    identity.value = { id: crypto.randomUUID(), jobId: props.jobId, jobTitle: props.jobTitle, company: props.company,
      started: new Date().toLocaleString('zh-CN', {hour12:false}), mode: stream ? '语音作答' : '文字作答',
      parent: repeatSet ? identity.value.id : null }
    const first = remember(turn, 0)
    alreadySaved.value = false
    reportTags.value = props.tags
    clearClips()
    rounds.value = [{ ...first, answer: '', clip: '' }]
    guide.value = first
    report.value = null
    checking.value = false
  } catch {
    if (session !== current) return
    callView.value?.disconnect()
    checking.value = false
    error.value = '面试暂时无法开始，请检查网络后重试。'
  } finally {
    if (session === current) loading.value = false
  }
}
watch(() => round.value?.question, question => {
  if (question && !report.value && !textOnly.value) callView.value?.replay(question)
})
async function submit() {
  if (loading.value || busy.value || !round.value?.answer.trim()) return
  const current = session
  loading.value = true
  error.value = ''
  try {
    const history = rounds.value.map(({ question, answer }) => ({ question, answer: answer.trim() }))
    if (history.length === guide.value.total) {
      const review = await aiApi.interviewReview(props.jobId, history)
      if (current !== session) return
      generated.value = new Date().toLocaleString('zh-CN', { hour12: false })
      report.value = review
      saveReport()
      callView.value.disconnect()
    } else {
      const turn = repeatSet?.[history.length] || await drawBankTurn(props, rounds.value, recent, guide.value.total)
        || await aiApi.interviewTurn(props.jobId, history)
      if (current !== session) return
      const next = remember(turn, history.length)
      rounds.value.push({ ...next, answer: '', clip: '' })
      guide.value = next
    }
  } catch { if (current === session) error.value = '暂时无法继续，你的回答仍在本页，请重试。' }
  finally { if (current === session) loading.value = false }
}
const route = useRoute()
watch(() => route.query.report, id => {
  const entry = saved.value.find(item => item.id === id)
  if (entry) viewReport(entry)
}, { immediate: true })
onBeforeUnmount(leave)
</script>

<style scoped>
.interview { overflow: hidden; border: 1px solid var(--line); border-radius: 16px; background: #fff; box-shadow: 0 14px 38px #17353a0b; }
.interview-head { display: flex; align-items: center; justify-content: space-between; padding: 18px 20px 13px; }
.interview-head h2 { margin: 3px 0 0; font-size: 19px; color: var(--text); }
.eyebrow { color: var(--brand-deep); font-size: 11px; letter-spacing: .08em; }
.mode { border-radius: 99px; padding: 6px 10px; color: #4d7660; background: #eef6ef; font-size: 11px; }
.lobby { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 0 20px 20px; }
.lobby p { margin: 0; color: var(--text-sub); line-height: 1.65; max-width: 76ch; }
.lobby .privacy { font-size: 12px; }
.stage-strip { display: grid; grid-template-columns: auto 1fr; gap: 7px 12px; padding: 12px 18px; color: var(--text-sub); font-size: 12px; }
.stage-strip span:nth-child(2) { justify-self: end; color: var(--brand-deep); }
.progress { display: flex; grid-column: 1 / -1; gap: 3px; }
.progress i { flex: 1; height: 3px; border-radius: 3px; background: var(--line); }
.progress i.active { background: var(--brand-deep); }
.reply-area { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 8px 12px; padding: 14px 18px 18px; }
.reply-area label { grid-column: 1 / -1; color: var(--text-sub); font-size: 12px; }
.reply-area textarea { box-sizing: border-box; width: 100%; resize: vertical; min-height: 62px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; font: inherit; line-height: 1.55; }
.reply-area :deep(.el-button) { min-height: 42px; margin: 0; }
.next-step { margin: -6px 18px 16px; color: #526d5c; font-size: 13px; line-height: 1.6; }
.conversation { margin: 0 18px 18px; padding-top: 10px; border-top: 1px solid var(--line); color: var(--text-sub); font-size: 13px; }
.conversation summary, .review-round summary { width: fit-content; cursor: pointer; }
.conversation h4 { color: var(--text); }
.interviewer-line, .candidate-line { padding: 9px 12px; border-radius: 9px; line-height: 1.6; white-space: pre-wrap; }
.interviewer-line { background: #f0f4f3; }
.candidate-line { background: #eff5fa; }
.conversation video, .review-round video { width: 100%; max-height: 250px; }
.report-top { display: flex; gap: 12px; align-items: flex-start; padding: 18px 20px; background: #f3f8f3; }
.report-check { display: grid; place-items: center; width: 27px; height: 27px; flex: none; border-radius: 50%; color: #fff; background: #498661; }
.report-top p, .closing { color: var(--text-sub); line-height: 1.65; }
.review-round { margin: 0 20px; padding: 16px 0; border-top: 1px solid var(--line); }
.round-label { color: var(--brand-deep); font-size: 12px; }
.review-round h3 { font-size: 15px; line-height: 1.6; }
.review-round blockquote { margin: 0; padding: 10px 12px; border-left: 2px solid #6c9b80; background: #f5f8f7; line-height: 1.6; }
.review-round dl { line-height: 1.65; }
.review-round dt { margin-top: 10px; font-weight: 600; }
.review-round dd, .error { color: var(--text-sub); margin: 4px 0 0; }
.review-round details p { color: var(--text-sub); }
.interview > :deep(.el-button) { margin: 8px 20px 20px; }
.error { padding: 0 20px 14px; color: #aa4545; font-size: 13px; }
@media (max-width: 620px) {
  .interview-head { padding: 15px; }
  .lobby { padding: 0 15px 16px; }
  .reply-area { grid-template-columns: 1fr; padding: 12px 12px 15px; }
  .reply-area :deep(.el-button) { width: 100%; }
}
.expanded {position:fixed;z-index:2000;inset:0;overflow:auto;overscroll-behavior:contain;border:0;border-radius:0;background:#f7f9fc}
.expanded .reply-area {background:white;grid-template-columns:1fr}
.expanded.reviewing {padding:clamp(12px,3vw,40px) max(4vw,calc((100vw - 1120px)/2));box-sizing:border-box}
.reviewing .interview-head {padding-inline:0;gap:10px}.reviewing .interview-head div{margin-right:auto}
.review-round,.reviewing .report-top {background:white;border-radius:14px;padding:18px 24px;margin:14px 0}
.report-actions {display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.lobby details {margin-top:16px}.lobby details button {color:var(--brand);background:transparent;border:0;cursor:pointer}
</style>
