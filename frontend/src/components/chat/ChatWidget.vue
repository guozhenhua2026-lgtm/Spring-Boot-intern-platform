<template>
  <div class="ai-chat">
    <transition name="panel">
      <section v-if="open" class="panel" role="dialog" aria-label="AI 求职助手">
        <header class="panel-head">
          <div class="head-main">
            <span class="mark" aria-hidden="true">
              <el-icon><MagicStick /></el-icon>
            </span>
            <div class="head-text">
              <p class="head-title">{{ historyOpen ? '最近对话' : 'AI 求职助手' }}</p>
              <p class="head-sub">{{ historyOpen ? '点一条接着聊' : headSub }}</p>
            </div>
          </div>
          <div class="head-actions">
            <button
              type="button"
              class="icon-btn"
              :aria-label="historyOpen ? '返回对话' : '历史对话'"
              @click="toggleHistory"
            >
              <el-icon><component :is="historyOpen ? ArrowLeft : Clock" /></el-icon>
            </button>
            <button type="button" class="icon-btn" aria-label="新对话" @click="newChat">
              <el-icon><Plus /></el-icon>
            </button>
            <button type="button" class="icon-btn" aria-label="收起" @click="open = false">
              <el-icon><Close /></el-icon>
            </button>
          </div>
        </header>

        <div ref="listEl" class="panel-body">
          <div v-if="historyOpen" class="history-view">
            <p v-if="!sessions.length" class="history-empty">还没有历史对话</p>
            <button
              v-for="s in sessions"
              :key="s.id"
              type="button"
              class="history-item"
              :class="{ active: s.id === sessionId }"
              @click="openSession(s.id)"
            >
              <span class="history-name">{{ s.title }}</span>
              <span class="history-time">{{ shortTime(s.updateTime) }}</span>
            </button>
          </div>

          <div v-else class="chat-flow">
          <div v-if="!items.length" class="intro">
            <p class="intro-title">想找什么样的实习？</p>
            <p class="intro-desc">我能查平台里的真实岗位，也能读你的简历和投递记录。</p>
            <div class="intro-chips">
              <button v-for="s in suggestions" :key="s" type="button" class="chip" @click="send(s)">
                {{ s }}
              </button>
            </div>
          </div>

          <template v-for="item in items" :key="item.key">
            <div v-if="item.kind === 'user'" class="row user">
              <p class="bubble user-bubble">{{ item.text }}</p>
            </div>

            <div v-else-if="item.kind === 'tool'" class="tool-row" :class="item.status">
              <span class="tool-dot" aria-hidden="true"></span>
              <span class="tool-text">{{ item.label }}</span>
              <span v-if="item.count" class="tool-count">{{ item.count }} 个</span>
            </div>

            <div v-else-if="item.kind === 'cards'" class="cards">
              <button
                v-for="job in item.jobs"
                :key="job.id"
                type="button"
                class="chat-job-card"
                @click="goJob(job.id)"
              >
                <span class="chat-job-main">
                  <span class="chat-job-title">{{ job.title }}</span>
                  <span class="chat-job-meta">
                    {{ job.companyName }}
                    <template v-if="job.city"> · {{ job.city }}</template>
                    <template v-if="job.salaryText"> · {{ job.salaryText }}</template>
                  </span>
                </span>
                <span v-if="job.score" class="chat-job-score">{{ job.score }}</span>
              </button>
            </div>

            <div v-else-if="item.kind === 'sources'" class="sources">
              <p class="sources-head">
                <el-icon><Link /></el-icon>
                联网搜索 · {{ item.items.length }} 条结果
              </p>
              <a
                v-for="(s, i) in item.items"
                :key="i"
                class="source-item"
                :href="s.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span class="source-site">{{ s.site }}</span>
                <span class="source-title">{{ s.title }}</span>
              </a>
            </div>

            <div v-else class="row bot">
              <div class="bubble bot-bubble" v-html="render(item.text)"></div>
            </div>
          </template>

          <div v-if="waiting" class="row bot">
            <p class="bubble bot-bubble typing"><i></i><i></i><i></i></p>
          </div>

          <p v-if="error" class="error-line">{{ error }}</p>
          </div>
        </div>

        <footer v-show="!historyOpen" class="panel-foot">
          <div class="composer">
            <textarea
              ref="inputEl"
              v-model="input"
              rows="1"
              placeholder="问岗位、问简历、问面试…"
              @keydown.enter.exact.prevent="send()"
              @input="grow"
            ></textarea>
            <button
              v-if="sending"
              type="button"
              class="send stop"
              aria-label="停止生成"
              @click="stop"
            >
              <el-icon><VideoPause /></el-icon>
            </button>
            <button
              v-else
              type="button"
              class="send"
              :disabled="!input.trim()"
              aria-label="发送"
              @click="send()"
            >
              <el-icon><Promotion /></el-icon>
            </button>
          </div>
          <p class="foot-note">{{ footNote }}</p>
        </footer>
      </section>
    </transition>

    <button v-if="!open" type="button" class="fab" aria-label="打开 AI 助手" @click="openPanel">
      <el-icon><MagicStick /></el-icon>
      <span class="fab-text">问 AI</span>
    </button>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Close, Clock, Link, MagicStick, Plus, Promotion, VideoPause } from '@element-plus/icons-vue'
import { chatApi } from '../../api/chat'

const route = useRoute()
const router = useRouter()

const open = ref(false)
const items = ref([])
const input = ref('')
const sending = ref(false)
const waiting = ref(false)
const error = ref('')
const sessionId = ref(null)
const sessions = ref([])
const historyOpen = ref(false)
const headSub = ref('会查平台真实岗位')
const footNote = ref('AI 会查真实数据，结论仍需自己判断')

const listEl = ref(null)
const inputEl = ref(null)
const suggestions = [
  '上海有哪些日薪 200 以上的实习',
  '网易游戏今年实习什么时候开',
  '我这简历适合投什么',
  '帮我看看我的投递进度'
]

let seq = 0
let controller = null
let lastSource = ''

const PAGE_NAMES = {
  jobs: '岗位广场',
  schedule: '招聘日程',
  recommend: '为我推荐',
  reports: '面试报告',
  practice: '计算机八股练习',
  profile: '我的简历',
  favorites: '我的收藏',
  applies: '投递记录',
  admin: '数据看板'
}

function pageContext() {
  if (route.name === 'jobDetail') {
    return `用户正在岗位详情页，jobId=${route.params.id}。如果他说“这个岗位”，指的就是它。`
  }
  return `用户当前在「${PAGE_NAMES[route.name] || '工作台'}」页面。`
}

function scroll() {
  nextTick(() => {
    if (listEl.value) {
      listEl.value.scrollTop = listEl.value.scrollHeight
    }
  })
}

function grow() {
  const el = inputEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 96) + 'px'
}

function openPanel() {
  open.value = true
  if (sessionId.value && !items.value.length) {
    loadHistory(sessionId.value)
  }
  nextTick(() => {
    scroll()
    inputEl.value?.focus()
  })
}

function shortTime(value) {
  if (!value) return ''
  return String(value).slice(5, 16).replace('T', ' ')
}

function esc(text) {
  return String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
}

// 只支持粗体、行内代码和短列表，够用且没有 XSS 面
function render(text) {
  if (!text) return ''
  const lines = esc(text).split('\n')
  let html = ''
  let inList = false
  lines.forEach((line) => {
    const t = line.trim()
    if (/^([-*]|\d+\.)\s+/.test(t)) {
      if (!inList) {
        html += '<ul>'
        inList = true
      }
      html += `<li>${t.replace(/^([-*]|\d+\.)\s+/, '')}</li>`
    } else {
      if (inList) {
        html += '</ul>'
        inList = false
      }
      if (t) html += `<p>${t}</p>`
    }
  })
  if (inList) html += '</ul>'
  return html
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+?)`/g, '<code>$1</code>')
}

async function send(preset) {
  const content = (preset ?? input.value).trim()
  if (!content || sending.value) return
  input.value = ''
  grow()
  error.value = ''
  open.value = true
  items.value.push({ key: ++seq, kind: 'user', text: content })
  sending.value = true
  waiting.value = true
  lastSource = ''
  scroll()

  let bot = null
  controller = new AbortController()

  try {
    await chatApi.stream(
      { sessionId: sessionId.value, content, pageContext: pageContext() },
      (event, data) => {
        if (event === 'meta') {
          sessionId.value = data.sessionId
          localStorage.setItem('chat_session', String(data.sessionId))
        } else if (event === 'tool') {
          if (data.status === 'start') {
            items.value.push({
              key: ++seq,
              kind: 'tool',
              name: data.name,
              label: data.label || '正在查询',
              status: 'start',
              count: 0
            })
          } else {
            const row = [...items.value].reverse().find((i) => i.kind === 'tool' && i.name === data.name)
            if (row) {
              row.status = 'done'
              row.count = data.count || 0
              row.label = toolLabel(data.name, data.count)
            }
          }
          scroll()
        } else if (event === 'cards') {
          items.value.push({ key: ++seq, kind: 'cards', jobs: data.jobs || [] })
          scroll()
        } else if (event === 'sources') {
          const list = (data.items || []).filter((s) => s && s.url && s.title)
          if (list.length) {
            items.value.push({ key: ++seq, kind: 'sources', items: list })
            scroll()
          }
        } else if (event === 'delta') {
          waiting.value = false
          if (!bot) {
            items.value.push({ key: ++seq, kind: 'bot', text: '' })
            bot = items.value[items.value.length - 1]
          }
          bot.text += data.text
          scroll()
        } else if (event === 'done') {
          lastSource = data.source
          if (data.source === 'LOCAL') {
            headSub.value = '本地模式 · 未连模型'
          } else {
            headSub.value = data.web ? '已检索网页来源' : '已回复'
          }
        } else if (event === 'error') {
          error.value = data.message
        }
      },
      controller.signal
    )
  } catch (e) {
    if (e.name !== 'AbortError') {
      error.value = '连不上服务，稍后再试'
    }
  } finally {
    sending.value = false
    waiting.value = false
    scroll()
  }
}

function stop() {
  controller?.abort()
  sending.value = false
  waiting.value = false
}

async function loadHistory(id) {
  try {
    const rows = await chatApi.messages(id)
    sessionId.value = id
    items.value = []
    rows.forEach((row) => {
      if (row.role === 'user') {
        items.value.push({ key: ++seq, kind: 'user', text: row.content })
      } else if (row.role === 'tool') {
        let jobs = []
        let sources = []
        try {
          const payload = row.toolPayload ? JSON.parse(row.toolPayload) : {}
          jobs = payload.jobs || []
          sources = payload.sources || []
        } catch {
          jobs = []
        }
        const count = sources.length || jobs.length
        items.value.push({ key: ++seq, kind: 'tool', name: row.toolName, label: toolLabel(row.toolName, count), status: 'done', count })
        if (sources.length) items.value.push({ key: ++seq, kind: 'sources', items: sources })
        if (jobs.length) items.value.push({ key: ++seq, kind: 'cards', jobs })
      } else if (row.content) {
        items.value.push({ key: ++seq, kind: 'bot', text: row.content })
      }
    })
    scroll()
  } catch {
    sessionId.value = null
    localStorage.removeItem('chat_session')
  }
}

function toolLabel(name, count) {
  if (name === 'search_web') return count ? '已联网搜索' : '联网没搜到'
  return {
    search_jobs: '已检索岗位',
    get_job_detail: '已读岗位详情',
    get_my_progress: '已读投递记录',
    prep_interview: '已生成面试题'
  }[name] || '已查询'
}

async function openSession(id) {
  historyOpen.value = false
  await loadHistory(id)
}

function newChat() {
  stop()
  sessionId.value = null
  items.value = []
  error.value = ''
  localStorage.removeItem('chat_session')
  headSub.value = '会查平台真实岗位'
  nextTick(() => inputEl.value?.focus())
}

function goJob(id) {
  open.value = false
  if (route.name === 'jobDetail' && String(route.params.id) === String(id)) return
  router.push(`/jobs/${id}`)
}

function onExternalOpen(event) {
  openPanel()
  const prompt = event.detail?.prompt
  if (prompt) {
    input.value = prompt
    grow()
    if (event.detail?.autoSend) send(prompt)
  }
}

async function toggleHistory() {
  historyOpen.value = !historyOpen.value
  if (historyOpen.value) {
    sessions.value = (await chatApi.sessions().catch(() => [])) || []
  }
}

onMounted(() => {
  const saved = localStorage.getItem('chat_session')
  if (saved) sessionId.value = Number(saved)
  window.addEventListener('open-ai-chat', onExternalOpen)
})

onBeforeUnmount(() => {
  window.removeEventListener('open-ai-chat', onExternalOpen)
  controller?.abort()
})
</script>

<style scoped>
.ai-chat {
  position: relative;
  z-index: 1750;
}

.fab {
  position: fixed;
  right: 26px;
  bottom: 26px;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 52px;
  padding: 0 20px 0 16px;
  border: 0;
  border-radius: 999px;
  background: var(--brand);
  color: #f7f6ee;
  font-family: var(--font-text);
  font-size: 14px;
  cursor: pointer;
  box-shadow: 0 12px 28px -18px rgba(21, 40, 29, 0.55);
  transition: background-color 0.18s ease, box-shadow 0.18s ease;
}
.fab:hover {
  background: var(--brand-deep);
}
.fab:active {
  transform: scale(0.97);
}
.fab .el-icon {
  font-size: 18px;
}
.fab-text {
  letter-spacing: 0.02em;
}

.panel {
  position: fixed;
  right: 26px;
  bottom: 26px;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  width: 404px;
  height: min(632px, calc(100vh - 76px));
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--card-bg);
  box-shadow: 0 34px 80px -34px rgba(21, 40, 29, 0.55), 0 2px 10px rgba(21, 40, 29, 0.06);
  overflow: hidden;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 14px 12px 16px;
  border-bottom: 1px solid var(--line);
  background: #ffffff;
}

.head-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 10px;
  background: var(--brand);
  color: #f4f2e6;
}
.mark .el-icon {
  font-size: 17px;
}

.head-text {
  min-width: 0;
}
.head-title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-main);
  letter-spacing: 0.01em;
}
.head-sub {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--text-hint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
}
.icon-btn {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--text-sub);
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}
.icon-btn:hover {
  background: var(--surface-muted);
  color: var(--brand-deep);
}

.panel-body {
  padding: 16px 16px 8px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}

.intro {
  padding: 18px 4px 8px;
}
.intro-title {
  margin: 0 0 6px;
  font-family: var(--font-display);
  font-size: 19px;
  color: var(--text-main);
}
.intro-desc {
  margin: 0 0 16px;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--text-hint);
}
.intro-chips {
  display: grid;
  gap: 8px;
}
.chip {
  padding: 10px 13px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: #fff;
  font-family: var(--font-text);
  font-size: 12.5px;
  color: var(--text-sub);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
}
.chip:hover {
  border-color: #a8bda9;
  color: var(--brand-deep);
  transform: translateX(2px);
}

.row {
  display: flex;
  margin-bottom: 10px;
}
.row.user {
  justify-content: flex-end;
}
.bubble {
  max-width: 84%;
  margin: 0;
  padding: 9px 13px;
  border-radius: 14px;
  font-size: 13px;
  line-height: 1.66;
  word-break: break-word;
}
.user-bubble {
  background: var(--brand);
  color: #f7f6ee;
  border-bottom-right-radius: 6px;
}
.bot-bubble {
  background: var(--surface-muted);
  color: var(--text-main);
  border: 1px solid var(--line);
  border-bottom-left-radius: 6px;
}
.bot-bubble :deep(p) {
  margin: 0 0 6px;
}
.bot-bubble :deep(p:last-child) {
  margin-bottom: 0;
}
.bot-bubble :deep(ul) {
  margin: 4px 0 6px;
  padding-left: 18px;
}
.bot-bubble :deep(li) {
  margin-bottom: 3px;
}
.bot-bubble :deep(strong) {
  font-weight: 500;
  color: var(--brand-deep);
}
.bot-bubble :deep(code) {
  padding: 1px 5px;
  border-radius: 5px;
  background: #e9ebdd;
  font-family: var(--font-mono);
  font-size: 12px;
}

.typing {
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 13px;
}
.typing i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #9aa792;
  animation: blink 1.2s infinite ease-in-out;
}
.typing i:nth-child(2) {
  animation-delay: 0.18s;
}
.typing i:nth-child(3) {
  animation-delay: 0.36s;
}
@keyframes blink {
  0%, 80%, 100% { opacity: 0.28; transform: translateY(0); }
  40% { opacity: 1; transform: translateY(-2px); }
}

.tool-row {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0 0 8px;
  padding: 5px 10px;
  border-radius: 8px;
  background: var(--surface-muted);
  font-size: 11.5px;
  color: var(--text-hint);
}
.tool-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--mint);
}
.tool-row.start .tool-dot {
  animation: pulse 1.1s infinite ease-in-out;
}
.tool-row.done .tool-dot {
  background: var(--success);
}
.tool-count {
  color: var(--brand-deep);
}
@keyframes pulse {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 1; }
}

.cards {
  display: grid;
  gap: 7px;
  margin: 0 0 10px;
}
.chat-job-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}
.chat-job-card:hover {
  border-color: #a8bda9;
  transform: translateY(-1px);
  box-shadow: 0 8px 18px -12px rgba(21, 40, 29, 0.4);
}
.chat-job-main {
  display: grid;
  gap: 3px;
  min-width: 0;
}
.chat-job-title {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-main);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.chat-job-meta {
  font-size: 11.5px;
  color: var(--text-hint);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.chat-job-score {
  flex: none;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--brand-soft);
  color: var(--brand-deep);
  font-family: var(--font-mono);
  font-size: 11px;
}

.sources {
  margin: 0 0 10px;
  padding: 9px 11px 7px;
  border: 1px solid var(--line-soft);
  border-left: 2px solid var(--mint);
  border-radius: 10px;
  background: #fbfbf3;
}
.sources-head {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 0 0 6px;
  font-size: 11px;
  letter-spacing: 0.02em;
  color: var(--text-hint);
}
.sources-head .el-icon {
  font-size: 12px;
  color: var(--brand);
}
.source-item {
  display: flex;
  align-items: baseline;
  gap: 7px;
  padding: 3px 0;
  text-decoration: none;
  color: var(--text-sub);
  transition: color 0.18s ease;
}
.source-item:hover .source-title {
  color: var(--brand-deep);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.source-site {
  flex: none;
  max-width: 96px;
  padding: 1px 6px;
  border-radius: 4px;
  background: #ecefe2;
  font-size: 10.5px;
  color: var(--text-hint);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.source-title {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--text-sub);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  transition: color 0.18s ease;
}

.error-line {
  margin: 4px 0 10px;
  font-size: 12px;
  color: var(--danger);
}

.panel-foot {
  padding: 10px 14px 12px;
  border-top: 1px solid var(--line-soft);
  background: #fffef9;
}
.composer {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 7px 7px 7px 12px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #fff;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.composer:focus-within {
  border-color: #9fb69f;
  box-shadow: 0 0 0 3px rgba(25, 85, 66, 0.07);
}
.composer textarea {
  flex: 1;
  max-height: 96px;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  font-family: var(--font-text);
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-main);
}
.composer textarea::placeholder {
  color: #9aa694;
}
.send {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: none;
  border: 0;
  border-radius: 10px;
  background: var(--brand);
  color: #f7f6ee;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.2s ease;
}
.send:hover:not(:disabled) {
  background: var(--brand-deep);
}
.send:disabled {
  background: #d8ddcf;
  color: #fffef9;
  cursor: not-allowed;
}
.send.stop {
  background: #b4534b;
}
.foot-note {
  margin: 7px 0 0;
  font-size: 10.5px;
  color: #9aa694;
  text-align: center;
}

.history-view {
  padding: 2px 0 8px;
}
.history-title {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--text-hint);
}
.history-empty {
  margin: 0;
  padding: 8px 2px;
  font-size: 12px;
  color: var(--text-hint);
}
.history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 8px 9px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  text-align: left;
}
.history-item:hover {
  background: var(--surface-muted);
}
.history-item.active {
  background: var(--brand-soft);
}
.history-name {
  font-size: 12.5px;
  color: var(--text-main);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.history-time {
  flex: none;
  font-size: 10.5px;
  color: var(--text-hint);
}

.panel-enter-active,
.panel-leave-active {
  transition: opacity 0.24s ease, transform 0.32s var(--spring-soft, cubic-bezier(0.34, 1.56, 0.64, 1));
  transform-origin: 100% 100%;
}
.panel-enter-from,
.panel-leave-to {
  opacity: 0;
  transform: translateY(14px) scale(0.96);
}

@media (max-width: 640px) {
  .fab {
    right: 16px;
    bottom: 16px;
    height: 48px;
    padding: 0 16px;
  }
  .panel {
    right: 0;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 82vh;
    border-radius: 20px 20px 0 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .panel-enter-active,
  .panel-leave-active,
  .fab {
    transition: none;
  }
  .typing i,
  .tool-row.start .tool-dot {
    animation: none;
  }
}
</style>
