<template>
  <div class="page practice-page">
    <template v-if="!activeTopic">
      <header class="practice-hero">
        <div class="hero-main">
          <h1 class="page-title">{{ favoritesOnly ? '题目收藏' : '计算机八股练习' }}</h1>
          <p class="page-desc">{{ favoritesOnly ? '已收藏 ' + favorites.size + ' 道题' : '选一个专题，先试着口述，再对照参考答案标记掌握程度。' }}</p>
          <dl v-if="!favoritesOnly" class="hero-stats">
            <div><dt>练习专题</dt><dd>{{ topicCount }}</dd></div>
            <div><dt>题库总量</dt><dd>{{ totalQuestions }}</dd></div>
            <div><dt>已完成题目</dt><dd>{{ completedQuestions }}</dd></div>
          </dl>
        </div>
        <div v-if="!favoritesOnly" class="hero-progress">
          <div class="progress-ring" :style="{ '--progress': `${overallProgress}%` }" role="progressbar"
            aria-label="整体练习进度" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="overallProgress">
            <div class="ring-center"><strong>{{ overallProgress }}%</strong><span>整体进度</span></div>
          </div>
        </div>
      </header>

      <section v-reveal class="catalog-section" aria-labelledby="catalog-title">
        <div class="catalog-heading">
          <div>
            <h2 id="catalog-title">{{ questionView ? '题目列表' : '练习专题' }}</h2>
          </div>
          <label class="search-box">
            <Search class="search-icon" />
            <input v-model="searchText" type="search" placeholder="搜索题干、专题或考点" aria-label="搜索题干、专题或考点" />
            <button v-if="searchText" type="button" aria-label="清除搜索" @click="searchText = ''">清除</button>
          </label>
        </div>

        <nav class="role-tabs" aria-label="知识方向筛选">
          <button
            v-for="role in roles"
            :key="role.id"
            type="button"
            :class="{ selected: activeRole === role.id }"
            :aria-pressed="activeRole === role.id"
            @click="activeRole = role.id"
          >{{ role.label }}<span>{{ role.id === 'all' ? topics.length + ' 个专题' : topics.filter((topic) => topic.role === role.id).length + ' 个专题 · ' + topics.filter((topic) => topic.role === role.id).reduce((sum, topic) => sum + topic.questions.length, 0) + ' 题' }}</span></button>
        </nav>

        <nav v-if="trackOptions.length" class="track-tabs" aria-label="细分知识点筛选">
          <button
            type="button"
            :class="{ selected: activeTrack === 'all' }"
            :aria-pressed="activeTrack === 'all'"
            @click="activeTrack = 'all'"
          >全部小类<span>{{ trackOptions.reduce((sum, track) => sum + track.topics, 0) }} 个专题 · {{ trackOptions.reduce((sum, track) => sum + track.questions, 0) }} 题</span></button>
          <button
            v-for="track in trackOptions"
            :key="track.id"
            type="button"
            :class="{ selected: activeTrack === track.id }"
            :aria-pressed="activeTrack === track.id"
            @click="activeTrack = track.id"
          >{{ track.label }}<span>{{ track.topics }} 个专题 · {{ track.questions }} 题</span></button>
        </nav>

        <div class="browse-controls">
          <router-link v-if="favoritesOnly" to="/practice" class="back-button">返回全部题目</router-link>
          <div v-else class="view-switch">
            <button :aria-pressed="!questionView" @click="showTopics">按专题</button>
            <button :aria-pressed="questionView" @click="browseQuestions = true">按题目</button>
            <router-link to="/practice/favorites" class="back-button">题目收藏（{{ favorites.size }}）</router-link>
          </div>
          <div class="filter-pair">
          <label>收藏状态
            <select v-model="favoriteFilter"><option value="all">全部题目</option><option value="yes">已收藏</option><option value="no">未收藏</option></select>
          </label>
          <label>掌握状态
            <select v-model="mastery"><option value="all">全部状态（{{ scopedRows.length }}）</option><option v-for="state in masteryStates" :key="state" :value="state">{{ state }}（{{ masteryCounts[state] }}）</option></select>
          </label>
          </div>
        </div>
        <div v-if="questionView && matches.length" class="bank-results">
          <p class="result-count">共 {{ matches.length }} 道题</p>
          <div v-for="row in matches.slice(0, limit)" :key="row.question.id" class="question-entry">
            <button class="bank-row" @click="openMatch(row)">
            <span class="bank-topic">{{ row.topic.title }}</span>
            <strong>{{ row.question.prompt }}</strong><PracticeStar class="bank-status" :status="row.status" />
            </button>
            <button class="favorite-toggle" :aria-pressed="favorites.has(row.question.id)" @click="toggleFavorite(row.question.id)">{{ favorites.has(row.question.id) ? '已收藏' : '收藏' }}</button>
          </div>
          <button v-if="limit < matches.length" class="back-button" @click="limit += 24">显示更多题目</button>
        </div>
        <div v-else-if="!questionView && filteredTopics.length" class="topic-grid">
          <article v-for="topic in filteredTopics" :key="topic.id" class="topic-card">
            <div class="topic-topline">
              <span class="topic-role">{{ trackNames[topic.track] || roleLabel(topic.role) }}</span>
              <span class="difficulty">{{ topic.questions.length }} 道问答</span>
            </div>
            <h3 class="topic-heading">{{ topic.title }}</h3>
            <p class="topic-description">{{ topic.questions[0].prompt }}</p>
            <div class="topic-tags"><span v-for="tag in topic.tags" :key="tag">{{ tag }}</span></div>
            <div class="topic-progress-line">
              <div class="progress-copy">{{ progressFor(topic).done }} / {{ topic.questions.length }} 题已完成</div>
              <div class="progress-track" aria-hidden="true"><span :style="{ width: `${progressFor(topic).percent}%` }"></span></div>
            </div>
            <div class="topic-actions">
              <button class="topic-action" type="button" @click="startTopic(topic)">
                {{ progressFor(topic).percent === 100 ? '重新练习' : progressFor(topic).done ? '继续练习' : '开始练习' }}
                <ArrowRight />
              </button>
              <button v-if="wrongQuestions(topic).length" type="button" class="retry-link" @click="startTopic(topic, 'wrong')">
                复习待巩固题（{{ wrongQuestions(topic).length }}）
              </button>
            </div>
          </article>
        </div>
        <div v-else class="empty-state">
          <Search />
          <p>{{ favoriteFilter === 'yes' && !favorites.size ? '还没有收藏题目' : mastery !== 'all' ? '当前筛选范围内没有「' + mastery + '」的题目' : '当前条件下没有题目' }}</p>
          <button v-if="mastery !== 'all' && scopedRows.length" @click="mastery = 'all'">查看全部掌握状态（{{ scopedRows.length }}）</button>
          <router-link v-else-if="favoriteFilter === 'yes' && !favorites.size" to="/practice">去题库选题</router-link>
          <button v-else type="button" @click="showTopics(); activeRole = 'all'; activeTrack = 'all'">重置筛选</button>
        </div>
        <p class="catalog-note">题目依据公开资料编写。掌握记录保存在当前浏览器。</p>
      </section>
    </template>

    <section v-else class="session-view" aria-live="polite">
      <div class="session-toolbar">
        <button class="back-button" type="button" @click="leaveSession"><ArrowLeft />{{ favoritesOnly ? '返回题目收藏' : '返回题库' }}</button>
        <div class="session-topic"><span>{{ roleLabel(activeTopic.role) }}</span><strong>{{ activeTopic.title }}</strong></div>
        <span class="session-counter">{{ favoritesOnly ? '本轮 ' + (currentIndex + 1) + ' / ' + sessionQuestions.length : '专题 ' + topicNumber(currentQuestion) + ' / ' + activeTopic.questions.length }}</span>
      </div>

      <div v-if="!sessionFinished" class="question-layout">
        <section class="question-card">
          <div class="question-meta">
            <span>第 {{ topicNumber(currentQuestion) }} 题</span>
            <PracticeStar :status="statusFor(activeTopic.id, currentQuestion.id)" />
            <button class="favorite-toggle" :aria-pressed="favorites.has(currentQuestion.id)" @click="toggleFavorite(currentQuestion.id)">{{ favorites.has(currentQuestion.id) ? '已收藏' : '收藏' }}</button>
          </div>
          <h1>{{ currentQuestion.prompt }}</h1>
          <p v-if="currentQuestion.caseId" class="case-credit">
            实战题 · 中文译文 · <a :href="'https://stackoverflow.com/q/' + currentQuestion.caseId" target="_blank" rel="noopener noreferrer">原题 · {{ currentQuestion.author }}</a>
            · <a :href="licenseUrl(currentQuestion.license)" target="_blank" rel="noopener noreferrer">{{ currentQuestion.license }}</a>
          </p>
          <div v-if="revealed || answered" class="explanation">
            <strong>参考答案</strong>
            <template v-if="currentQuestion.caseId">
              <p v-if="caseAnswer" class="case-text">{{ caseAnswer.text }}</p>
              <p v-else>可通过下方链接查看原答。</p>
              <details v-if="caseAnswer?.originalText" :key="currentQuestion.id"><summary>对照英文原文</summary><strong>{{ currentQuestion.originalPrompt }}</strong><p class="case-text" lang="en">{{ caseAnswer.originalText }}</p></details>
              <a :href="'https://stackoverflow.com/a/' + currentQuestion.answerId" target="_blank" rel="noopener noreferrer">完整采纳答案 ↗</a>
              <span v-if="caseAnswer"> · {{ caseAnswer.author }} · <a :href="licenseUrl(caseAnswer.license)" target="_blank" rel="noopener noreferrer">{{ caseAnswer.license }}</a> · 采纳答案摘译</span>
            </template>
            <template v-else>
              <p>{{ currentQuestion.explanation }}</p>
              <a :href="activeTopic.source" target="_blank" rel="noopener noreferrer">{{ activeTopic.sourceName }} ↗</a>
            </template>
          </div>
          <div class="question-footer">
            <el-button v-if="!revealed && !answered" type="primary" @click="revealed = true">查看参考答案</el-button>
            <fieldset class="self-rating">
              <legend>掌握程度</legend>
              <label><input type="radio" name="mastery-rating" :checked="currentRating === false" @change="saveRating(false)">待巩固</label>
              <label><input type="radio" name="mastery-rating" :checked="currentRating === true" @change="saveRating(true)">已掌握</label>
            </fieldset>
          </div>
          <nav class="step-nav" aria-label="切换题目">
            <button :disabled="currentIndex === 0" @click="jumpToQuestion(currentIndex - 1)">上一题</button>
            <el-button type="primary" @click="nextQuestion">{{ currentIndex === sessionQuestions.length - 1 ? '结束本轮' : '下一题' }}<ArrowRight /></el-button>
          </nav>
        </section>

        <aside class="session-aside">
          <div class="aside-card">
            <div class="aside-progress-head"><span>本专题进度</span><strong>{{ progressFor(activeTopic).done }} / {{ activeTopic.questions.length }}</strong></div>
            <div class="progress-track"><span :style="{ width: `${progressFor(activeTopic).percent}%` }"></span></div>
            <p>已完成的题目会自动保存在本地，下次可以从未完成处继续</p>
          </div>
          <div class="aside-card question-index-card">
            <span class="aside-title">题目列表</span>
            <div class="question-menu">
              <button
                v-for="(question, index) in sessionQuestions"
                :key="question.id"
                type="button"
                :class="{ current: index === currentIndex, done: isQuestionDone(question.id) }"
                :aria-current="index === currentIndex ? 'step' : undefined"
                @click="jumpToQuestion(index)"
              ><PracticeStar compact :status="statusFor(questionTopics.get(question.id).id, question.id)" /><span>{{ topicNumber(question) }}</span>{{ question.prompt }} <small v-if="favorites.has(question.id)">已收藏</small></button>
            </div>
            <div class="index-legend"><PracticeStar v-for="state in ['未练习', '待巩固', '已掌握']" :key="state" :status="state" /></div>
          </div>
        </aside>
      </div>

      <div v-else class="result-card">
        <span class="result-mark"><Check /></span>
        <h1>本轮练习完成</h1>
        <p class="result-summary">已掌握 <strong>{{ sessionCorrect }}</strong> 道，共完成 {{ sessionAnswered }} 道</p>
        <div class="result-actions">
          <el-button v-if="!favoritesOnly && wrongQuestions(activeTopic).length" type="primary" @click="startTopic(activeTopic, 'wrong')">复习待巩固题（{{ wrongQuestions(activeTopic).length }}）</el-button>
          <el-button @click="restartTopic">再练一遍</el-button>
          <el-button @click="leaveSession">选择其他专题</el-button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight, Check, Search } from '@element-plus/icons-vue'
import PracticeStar from '../components/PracticeStar.vue'
import { roles, topics, tracks } from '../data/practice'
import { userStore } from '../store/user'

const storageKey = 'shizhi-cs-recall-v1:' + (userStore.user?.username ?? userStore.user?.id ?? 'local')
const roleNames = Object.fromEntries(roles.map(({ id, label }) => [id, label]))
const route = useRoute()
const favoritesOnly = computed(() => route.name === 'practiceFavorites')
const favoritePrefix = storageKey + ':favorite:'
const favorites = ref(new Set())
function refreshFavorites() {
  const ids = new Set()
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(favoritePrefix) && localStorage.getItem(key) === '1') ids.add(key.slice(favoritePrefix.length))
    }
    favorites.value = ids
  } catch { /* 浏览器禁用存储时保留本页状态 */ }
}
function toggleFavorite(id) {
  const key = favoritePrefix + id
  try {
    if (favorites.value.has(id)) {
      localStorage.removeItem(key)
      favorites.value.delete(id)
    } else {
      localStorage.setItem(key, '1')
      favorites.value.add(id)
    }
  } catch { ElMessage.warning('当前浏览器无法保存收藏') }
}
function syncFavorites(event) {
  if (!event.key || event.key.startsWith(favoritePrefix)) refreshFavorites()
  if (!event.key || event.key === storageKey) progress.value = loadProgress()
}
onMounted(() => { refreshFavorites(); window.addEventListener('storage', syncFavorites) })
onBeforeUnmount(() => window.removeEventListener('storage', syncFavorites))
const loadProgress = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '{}')
    return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {}
  } catch {
    return {}
  }
}

const progress = ref(loadProgress())
const activeRole = ref('all')
const activeTrack = ref('all')
const searchText = ref('')
const mastery = ref('all')
const browseQuestions = ref(false)
const favoriteFilter = ref(favoritesOnly.value ? 'yes' : 'all')
const masteryStates = ['未练习', '待巩固', '已掌握']
const questionView = computed(() => favoritesOnly.value || browseQuestions.value || !!searchText.value.trim() || mastery.value !== 'all' || favoriteFilter.value !== 'all')
const limit = ref(24)
watch(activeRole, () => { activeTrack.value = 'all' })
watch([searchText, mastery, activeRole, activeTrack, favoriteFilter], () => { limit.value = 24 })
function showTopics() {
  searchText.value = ''
  mastery.value = 'all'
  favoriteFilter.value = favoritesOnly.value ? 'yes' : 'all'
  browseQuestions.value = false
}
const activeTopic = ref(null)
const sessionQuestions = ref([])
const currentIndex = ref(0)
const revealed = ref(false)
const roundAnswers = ref({})
const answered = computed(() => currentQuestion.value && isQuestionDone(currentQuestion.value.id))
const sessionFinished = ref(false)
const sessionAnswered = computed(() => Object.keys(roundAnswers.value).length)
const sessionCorrect = computed(() => sessionQuestions.value.filter(q => roundAnswers.value[q.id] === true).length)

const topicCount = computed(() => topics.length)
const totalQuestions = computed(() => topics.reduce((sum, topic) => sum + topic.questions.length, 0))
const completedQuestions = computed(() => topics.reduce((sum, topic) => sum + progressFor(topic).done, 0))
const overallProgress = computed(() => totalQuestions.value ? Math.round((completedQuestions.value / totalQuestions.value) * 100) : 0)
const trackNames = Object.fromEntries(tracks.map(({ id, label }) => [id, label]))
const trackOptions = computed(() => {
  if (activeRole.value === 'all') return []
  return tracks
    .filter(track => track.role === activeRole.value)
    .map(track => {
      const list = topics.filter(topic => topic.track === track.id)
      return { ...track, topics: list.length, questions: list.reduce((sum, topic) => sum + topic.questions.length, 0) }
    })
    .filter(track => track.topics)
})
const filteredTopics = computed(() => topics.filter(topic =>
  (activeRole.value === 'all' || topic.role === activeRole.value) &&
  (activeTrack.value === 'all' || topic.track === activeTrack.value)))
function statusFor(topicId, questionId) {
  const saved = progress.value[topicId]?.[questionId]
  return saved ? (saved.correct ? '已掌握' : '待巩固') : '未练习'
}
const scopedRows = computed(() => {
  const needle = searchText.value.trim().toLowerCase()
  return filteredTopics.value.flatMap(topic => topic.questions.map(question => {
    const status = statusFor(topic.id, question.id)
    return { topic, question, status }
  })).filter(({ topic, question }) =>
    (favoriteFilter.value === 'all' || favorites.value.has(question.id) === (favoriteFilter.value === 'yes')) &&
    [topic.title, ...topic.tags, question.prompt, question.originalPrompt].join(' ').toLowerCase().includes(needle))
})
const masteryCounts = computed(() => {
  const counts = Object.fromEntries(masteryStates.map(state => [state, 0]))
  for (const row of scopedRows.value) counts[row.status]++
  return counts
})
const matches = computed(() => scopedRows.value.filter(row => mastery.value === 'all' || row.status === mastery.value))
function openMatch(row) {
  startTopic(row.topic, 'all')
  sessionQuestions.value = matches.value.filter(match => favoritesOnly.value || match.topic === row.topic).map(match => match.question)
  jumpToQuestion(sessionQuestions.value.findIndex(q => q.id === row.question.id))
}
const currentQuestion = computed(() => sessionQuestions.value[currentIndex.value])
const answerFiles = import.meta.glob('../data/bank/cases/*.json', { import: 'default' })
const caseAnswer = ref(null)
function licenseUrl(license) {
  return 'https://creativecommons.org/licenses/by-sa/' + license.split(' ').at(-1) + '/'
}
watch(() => [currentQuestion.value, revealed.value || answered.value], async ([q, visible], _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  caseAnswer.value = null
  if (!q?.caseId || !visible) return
  try {
    const data = await answerFiles['../data/bank/cases/' + activeTopic.value.id + '.json']()
    if (current) caseAnswer.value = data[q.caseId]
  } catch { /* 原答链接在离线资源加载失败时仍可使用 */ }
})
const currentRating = computed(() => progress.value[activeTopic.value?.id]?.[currentQuestion.value?.id]?.correct)

const roleLabel = (id) => roleNames[id] || '计算机八股练习'
const progressFor = (topic) => {
  const saved = progress.value[topic.id] || {}
  const done = topic.questions.filter((question) => Object.hasOwn(saved, question.id)).length
  return { done, percent: Math.round((done / topic.questions.length) * 100) }
}
const isQuestionDone = (id) => roundAnswers.value[id] !== undefined
const questionTopics = new Map(topics.flatMap(topic => topic.questions.map(q => [q.id, topic])))
const topicNumber = question => questionTopics.get(question.id).questions.findIndex(q => q.id === question.id) + 1
const wrongQuestions = (topic) => topic.questions.filter(q => progress.value[topic.id]?.[q.id]?.correct === false)

const startTopic = (topic, mode = 'continue') => {
  activeTopic.value = topic
  const saved = progress.value[topic.id] || {}
  const firstPending = topic.questions.findIndex(q => !Object.hasOwn(saved, q.id))
  const continuing = mode === 'continue' && firstPending >= 0
  sessionQuestions.value = mode === 'wrong' ? wrongQuestions(topic) : topic.questions
  currentIndex.value = continuing ? firstPending : 0
  revealed.value = false
  roundAnswers.value = continuing ? Object.fromEntries(
    topic.questions.filter(q => Object.hasOwn(saved, q.id)).map(q => [q.id, saved[q.id].correct])
  ) : {}
  sessionFinished.value = false
  window.scrollTo(0, 0)
}

const saveRating = (mastered) => {
  const question = currentQuestion.value
  roundAnswers.value[question.id] = mastered
  const topicId = activeTopic.value.id
  const saved = { ...progress.value, ...loadProgress() }
  saved[topicId] = { ...saved[topicId], [question.id]: { ...saved[topicId]?.[question.id], correct: mastered } }
  progress.value = saved
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved))
  } catch {
    ElMessage.warning('当前浏览器无法保存进度，本轮仍可继续作答')
  }
}

const nextQuestion = () => {
  if (typeof currentRating.value === 'boolean') roundAnswers.value[currentQuestion.value.id] = currentRating.value
  if (currentIndex.value === sessionQuestions.value.length - 1) {
    sessionFinished.value = true
  } else {
    jumpToQuestion(currentIndex.value + 1)
  }
}

const jumpToQuestion = (index) => {
  currentIndex.value = index
  activeTopic.value = questionTopics.get(sessionQuestions.value[index].id)
  revealed.value = false
}

const restartTopic = () => {
  const queue = sessionQuestions.value.filter(q => favoriteFilter.value === 'all' || favorites.value.has(q.id) === (favoriteFilter.value === 'yes'))
  if (!queue.length) return leaveSession()
  sessionQuestions.value = queue
  roundAnswers.value = {}
  sessionFinished.value = false
  jumpToQuestion(0)
}
const leaveSession = () => {
  activeTopic.value = null
  sessionQuestions.value = []
}
watch(favoritesOnly, () => { leaveSession(); showTopics(); activeRole.value = 'all'; limit.value = 24 })
</script>

<style scoped>
.case-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.case-credit { color: var(--muted); font-size: 14px; }
.filter-pair { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.self-rating { border: 0; margin: 0; padding: 0; display: flex; gap: 12px; }
.self-rating legend { color: var(--muted); }
.self-rating label { display: inline-flex; align-items: center; min-height: 44px; gap: 3px; cursor: pointer; }
.self-rating input { accent-color: var(--green); }
.question-footer { flex-wrap: wrap; gap: 10px; }
.question-entry { display: flex; align-items: center; gap: 6px; padding-right: 10px; border-top: 1px solid var(--line); }
.question-entry .bank-row { flex: 1; min-width: 0; width: auto; border: 0; }
.favorite-toggle { min-height: 44px; min-width: 75px; padding: 6px 9px; border: 1px solid var(--line); border-radius: 8px; color: var(--ink); background: var(--paper); font: inherit; cursor: pointer; }
.favorite-toggle[aria-pressed=true] { color: var(--green); background: var(--pale); }
.question-meta .favorite-toggle { margin-left: auto; }
.browse-controls, .view-switch, .step-nav {
  display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
}
.browse-controls, .step-nav { justify-content: space-between; margin: 16px 0; }
.browse-controls select, .view-switch button, .step-nav button {
  font: inherit; color: var(--ink); min-height: 44px; padding: 6px 14px; border: 1px solid var(--line);
  border-radius: 8px; background: var(--paper); cursor: pointer;
}
.browse-controls select { margin-left: 6px; }
.view-switch button[aria-pressed=true] { background: var(--green); color: white; }
.step-nav button:disabled { opacity: .45; cursor: default; }
.step-nav :deep(.el-button svg) { width: 16px; height: 16px; margin-left: 5px; }
.bank-results { border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--paper); }
.result-count { padding: 0 18px; color: var(--muted); }
.bank-row { display: grid; grid-template-columns: minmax(90px, 16%) 1fr auto; align-items: center;
  gap: 16px; width: 100%; min-height: 60px; padding: 12px 18px; color: var(--ink); font: inherit;
  text-align: left; cursor: pointer; background: var(--paper); border: 0; border-top: 1px solid var(--line); }
.bank-row:hover, .question-menu button:hover { background: var(--pale); }
.bank-topic, .bank-status { color: var(--muted); font-size: 13px; }
.question-menu { display: grid; max-height: 440px; overflow-y: auto; margin-top: 12px; }
.question-menu button { width: 100%; min-height: 44px; background: transparent; color: var(--ink); border: 0;
  border-bottom: 1px solid var(--line); text-align: left; font: inherit; font-size: 14px; line-height: 1.5; padding: 10px 8px; cursor: pointer; }
.question-menu button span { font-weight: 700; margin-right: 8px; }
.question-menu button[aria-current=step] { background: var(--pale); box-shadow: inset 3px 0 var(--green); }
.question-menu b { margin-left: 5px; }
.practice-page :is(button, select, input):focus-visible { outline: 2px solid var(--green); outline-offset: 2px; }
@media(max-width: 640px) {
  .bank-row { grid-template-columns: 1fr auto; gap: 4px; }
  .bank-row strong { grid-row: 2; grid-column: 1 / -1; font-size: 16px; }
  .bank-status { grid-column: 2; grid-row: 1; }
}
.practice-page {
  --ink: #17281e;
  --green: #195542;
  --orange: #b55323;
  --muted: #4e5a51;
  --line: #e4e6de;
  --paper: #ffffff;
  --pale: #f2f3ee;
  color: var(--ink);
}

.practice-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(150px, 30%);
  min-height: 230px;
  margin-bottom: clamp(26px, 3vw, 40px);
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: #ffffff;
}

.hero-main { padding: clamp(24px, 3vw, 42px); }
.practice-hero .page-title {
  margin: 0;
  color: var(--ink);
  font-size: clamp(30px, 3.4vw, 44px);
  font-weight: 600;
  letter-spacing: -.035em;
}
.practice-hero .page-desc { margin: 12px 0 0; color: #506051; }
.hero-stats { display: flex; flex-wrap: wrap; gap: clamp(18px, 3vw, 48px); margin: 25px 0 0; }
.hero-stats div { display: flex; flex-direction: column-reverse; }
.hero-stats dd, .ring-center strong {
  font-family: var(--font-display);
  font-variant-numeric: tabular-nums;
  letter-spacing: -.04em;
}
.hero-stats dd { margin: 0 0 4px; font-size: clamp(25px, 2.1vw, 36px); font-weight: 630; line-height: 1; }
.hero-stats dt { color: var(--muted); font-size: 12px; }
.hero-progress {
  position: relative;
  display: grid;
  place-items: center;
  color: #f2f6ef;
  background: #14352a;
}
.progress-ring {
  position: relative;
  display: grid;
  place-items: center;
  width: clamp(112px, 12vw, 165px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: conic-gradient(#f2a86b var(--progress), #2c4f3e 0);
}
.ring-center {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 3px;
  width: 89%;
  height: 89%;
  border-radius: 50%;
  background: #14352a;
}
.ring-center strong { color: #f2f6ef; font-size: clamp(25px, 3vw, 44px); line-height: 1; }
.ring-center span { color: #b9cabf; font-size: 12px; }

.catalog-heading, .topic-topline, .progress-copy, .question-footer, .aside-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.catalog-heading { margin-bottom: 17px; }
.catalog-heading h2 { margin: 0; font-size: clamp(21px, 2vw, 28px); letter-spacing: -.04em; }
.search-box {
  display: flex;
  align-items: center;
  gap: 9px;
  width: min(260px, 48%);
  min-height: 42px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--paper);
}
.search-box:focus-within { outline: 2px solid var(--green); outline-offset: 2px; }
.search-icon { width: 16px; flex: none; color: var(--muted); }
.search-box input { width: 100%; min-width: 0; padding-block: 5px; outline: none; border: 0; font: inherit; color: var(--ink); background: transparent; }
.search-box input::placeholder { color: var(--muted); }
.search-box button, .retry-link, .empty-state button {
  flex: none; padding: 0; border: 0; color: var(--green); background: transparent; cursor: pointer;
}
.role-tabs {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 20px;
}
.role-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 38px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 24px;
  background: transparent;
  color: var(--muted);
  font-size: 14px;
  white-space: nowrap;
  cursor: pointer;
}
.role-tabs button:hover { background: #e8ebda; color: var(--ink); }
.role-tabs button.selected { background: #214535; color: #fffdf0; }
.role-tabs button span { font-family: var(--font-mono); font-size: 11px; }
.track-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: -8px 0 18px; }
.track-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  background-color: transparent;
  font-size: 12.5px;
  cursor: pointer;
  transition: color .16s ease, background-color .16s ease, border-color .16s ease;
}
.track-tabs button span { font-family: var(--font-mono); font-size: 10.5px; color: #93a08a; }
.track-tabs button:hover { color: var(--ink); border-color: #b9c3aa; background-color: #eef0e2; }
.track-tabs button.selected { color: #fffdf0; background-color: #447457; border-color: #447457; }
.track-tabs button.selected span { color: #d9e4cc; }
.topic-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 14px; }
.topic-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: clamp(16px, 1.7vw, 22px);
  color: var(--ink);
  background-color: var(--paper);
  transition: border-color .18s ease;
}
.topic-card:hover, .topic-card:focus-within { border-color: var(--line-strong); }
.topic-topline { margin-bottom: 13px; font-size: 11px; }
.topic-role { display: inline-flex; align-items: center; gap: 7px; color: var(--muted); }
.topic-role::before { content: ''; width: 10px; height: 3px; background: #ce7c45; }
.difficulty { padding: 1px 6px; border: 1px solid #d5ddc7; border-radius: 5px; color: #4c6748; font-size: 11px; }
.difficulty.level-进阶 { border-color: #e6cfb2; color: #915620; }
.topic-heading { margin: 0; font-size: clamp(15px, 1.15vw, 18px); line-height: 1.45; font-weight: 650; letter-spacing: -.02em; }
.topic-description { margin: 7px 0 11px; font-size: 12.5px; color: var(--muted); line-height: 1.6; }
.topic-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.topic-tags span { padding: 2px 6px; border-radius: 4px; color: #5d664e; background: var(--pale); font-size: 11px; }
.topic-progress-line { margin-top: auto; padding-top: 16px; }
.progress-copy { color: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; }
.progress-track { height: 4px; margin-top: 8px; border-radius: 4px; overflow: hidden; background: #e5e8d9; }
.progress-track span { display: block; height: 100%; background: #447457; transition: width .2s ease; }
.topic-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; margin-top: 11px; }
.topic-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid #c5ceb8;
  border-radius: 7px;
  color: var(--ink);
  background-color: var(--paper);
  font-size: 13px;
  font-weight: 550;
  cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease;
}
.topic-action:hover, .topic-action:focus-visible { color: #fffdf0; background-color: var(--green); border-color: var(--green); }
.topic-action svg, .back-button svg, .question-footer :deep(.el-button svg) { width: 13px; }
.retry-link { min-height: 34px; color: var(--orange); font-size: 12.5px; }
.catalog-note { margin: 22px 0 0; color: var(--muted); text-align: center; font-size: 12px; }
.empty-state { display: grid; justify-items: center; align-content: center; min-height: 190px; border: 1px dashed var(--line); border-radius: 14px; color: var(--muted); }
.empty-state svg { width: 24px; }
.empty-state button { min-height: 40px; text-decoration: underline; text-underline-offset: 3px; }

.session-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 15px;
  padding-block: 0 16px;
  margin-bottom: 18px;
  border-bottom: 1px solid var(--line);
}
.back-button { display: inline-flex; align-items: center; gap: 7px; min-height: 42px; padding: 0; border: 0; color: var(--green); background: transparent; cursor: pointer; }
.back-button:hover { text-decoration: underline; }
.session-topic { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; padding-left: 14px; border-left: 1px solid var(--line); }
.session-topic span, .session-counter { font-size: 13px; color: var(--muted); }
.session-counter { margin-left: auto; font-family: var(--font-mono); }
.question-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(190px, 23%); gap: 16px; align-items: start; }
.question-card, .aside-card, .result-card { border: 1px solid var(--line); border-radius: 15px; background: var(--paper); }
.question-card { padding: clamp(20px, 3vw, 42px); }
.question-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; color: var(--muted); font-size: 13px; }
.question-meta > span:first-child { color: var(--green); font-weight: 700; }
.question-card h1 { margin: 20px 0 22px; font-size: clamp(19px, 1.75vw, 25px); line-height: 1.65; font-weight: 600; overflow-wrap: anywhere; }
.question-code { margin: -6px 0 20px; padding: 14px; border-radius: 7px; color: #e0eacd; background: #254334; white-space: pre-wrap; overflow-wrap: anywhere; font: 14px/1.6 var(--font-mono); }
.option-list { display: grid; gap: 9px; }
.option-item {
  display: flex; align-items: center; gap: 12px;
  width: 100%; min-height: 53px; padding: 10px 13px;
  border: 1px solid var(--line); border-radius: 9px;
  color: #3e4d43; background: #fffefb; cursor: pointer; text-align: left;
  transition: border-color .16s ease, background-color .16s ease;
}
.option-item:hover:not(:disabled), .option-item.selected { border-color: #739371; background: #f3f5e9; }
.option-key { display: grid; width: 28px; height: 28px; flex: none; place-items: center; border-radius: 5px; color: var(--green); background: var(--pale); font: 14px var(--font-mono); }
.selected .option-key, .right .option-key { background: var(--green); color: white; }
.wrong .option-key { background: #a34e32; color: white; }
.option-item:disabled { cursor: default; }
.option-item.right { border-color: #82a180; color: #305d42; background: #edf4e9; }
.option-item.wrong { border-color: #d3a18b; color: #87472e; background: #fdf2e9; }
.option-text { font-size: 15px; line-height: 1.6; overflow-wrap: anywhere; }
.option-result { width: 17px; flex: none; margin-left: auto; }
.explanation { padding: 16px 18px; margin-top: 16px; border-left: 3px solid #bc7149; border-radius: 0 8px 8px 0; color: #683e2d; background: #fbefe3; }
.explanation.correct { border-color: #5d875f; color: #33593e; background: #edf4e9; }
.explanation-title { display: flex; align-items: center; gap: 5px; font-weight: 650; }
.explanation-title svg { width: 16px; }
.explanation p { margin: 7px 0 0; font-size: 14px; line-height: 1.75; }
.question-footer { padding-top: 16px; margin-top: 22px; border-top: 1px solid var(--line); font-size: 13px; color: var(--muted); }
.question-footer :deep(.el-button), .result-actions :deep(.el-button) { min-height: 42px; margin: 0; }
.question-footer :deep(.el-button svg) { margin-left: 5px; }
.session-aside { display: grid; gap: 14px; }
.aside-card { padding: 18px; }
.aside-progress-head, .aside-title { font-size: 15px; font-weight: 600; }
.aside-progress-head strong { font-size: 13px; font-family: var(--font-mono); }
.aside-card p { color: var(--muted); font-size: 13px; line-height: 1.65; margin: 12px 0 0; }
.question-index-list { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 14px; }
.question-index-list button { width: 41px; height: 41px; border: 1px solid var(--line); border-radius: 7px; color: var(--ink); background: var(--paper); cursor: pointer; font: 14px var(--font-mono); }
.question-index-list button.current, .legend-current { outline: 2px solid #8e552e; outline-offset: -2px; }
.question-index-list button.done, .legend-done { background: #dcebd8; }
.index-legend { display: flex; gap: 12px; margin-top: 15px; color: var(--muted); font-size: 12px; }
.index-legend span { display: inline-flex; align-items: center; gap: 5px; }
.index-legend i { width: 12px; height: 12px; border-radius: 3px; }
.result-card { display: grid; min-height: 360px; padding: 32px 20px; place-content: center; justify-items: center; text-align: center; }
.result-mark { display: grid; width: 60px; height: 60px; border-radius: 50%; place-items: center; color: var(--paper); background: var(--green); }
.result-mark svg { width: 25px; }
.result-card h1 { margin: 18px 0 0; font-size: 28px; }
.result-summary { margin: 10px 0 0; color: var(--muted); }
.result-summary strong { color: var(--green); font-size: 24px; }
.result-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 23px; }
@media (max-width: 1020px) {
  .question-layout { grid-template-columns: 1fr; }
  .session-aside { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 620px) {
  .practice-hero { min-height: 0; grid-template-columns: minmax(0, 1fr) 28%; margin-bottom: 24px; }
  .hero-main { padding: 22px 15px; }
  .hero-stats { gap: 13px; margin-top: 18px; }
  .hero-stats dt { font-size: 11px; }
  .practice-hero .page-desc { font-size: 13px; line-height: 1.6; }
  .progress-ring { width: 76%; outline-offset: 4px; }
  .ring-center { gap: 2px; }
  .ring-center strong { font-size: clamp(17px, 4.7vw, 27px); }
  .ring-center span { font-size: 10px; }
  .catalog-heading { flex-wrap: wrap; gap: 10px; }
  .search-box { width: min(220px, 60%); }
  .role-tabs { flex-wrap: nowrap; overflow-x: auto; padding-block: 3px 10px; }
  .role-tabs button { min-height: 42px; padding-inline: 10px; }
  .session-aside { grid-template-columns: minmax(0, 1fr); }
  .session-toolbar { gap: 8px; }
  .session-topic { flex: 1; gap: 2px 7px; padding-left: 8px; }
}
@media (max-width: 380px) {
  .hero-main { padding: 18px 12px; }
  .hero-stats { gap: 10px; }
  .topic-card { padding: 17px; }
  .question-card { padding: 17px 14px; }
  .question-footer { align-items: flex-start; }
}
</style>
