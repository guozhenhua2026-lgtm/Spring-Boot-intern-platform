<template>
  <div class="page jobs-page">
    <header class="hero">
      <div class="hero-copy">
        <h1 class="page-title">实习岗位广场</h1>
        <p class="page-desc">按城市与职能找机会，也可以从你的简历出发。</p>
        <div class="hero-actions">
          <router-link class="hero-link" to="/recommend">
            查看岗位推荐 <el-icon><TopRight /></el-icon>
          </router-link>
          <router-link class="hero-link is-ghost" to="/profile">完善我的简历</router-link>
        </div>
      </div>
      <dl class="hero-meta">
        <div><dt>收录岗位</dt><dd>{{ jobCountText }}</dd></div>
        <div><dt>覆盖城市</dt><dd>{{ cityCountText }}</dd></div>
        <div v-if="overview.mergedCount"><dt>已合并重复岗位</dt><dd>{{ mergedCountText }}</dd></div>
      </dl>
    </header>

    <details class="source-times" @toggle="showSyncTimes">
      <summary>官网同步时间</summary>
      <p v-if="syncMessage" role="status">{{ syncMessage }}</p>
      <p v-for="s in syncSources" :key="s.name">{{ s.name }} · {{ s.state }} · 最近成功 {{ s.lastSuccess ? new Date(s.lastSuccess).toLocaleString('zh-CN') : '尚无记录' }}</p>
    </details>
    <section class="filter-section" aria-label="筛选岗位">
      <form class="search-bar" role="search" @submit.prevent="search">
        <el-icon class="search-symbol"><Search /></el-icon>
        <el-input
          v-model="query.keyword" @input="editKeyword"
          placeholder="搜索岗位、公司或关键词"
          aria-label="搜索岗位、公司或关键词"
          clearable
          class="search-input"
          @clear="search"
        />
        <el-button class="search-button" type="primary" native-type="submit">搜索岗位</el-button>
      </form>
      <div class="filter-row">
        <div class="filter-field">
          <label for="job-city">城市</label>
          <el-select id="job-city" v-model="query.city" aria-label="城市" placeholder="全部城市" clearable @change="search">
            <el-option v-for="c in filters.cities" :key="c" :label="c" :value="c" />
          </el-select>
        </div>
        <div class="filter-field">
          <label for="job-category">职能方向</label>
          <el-cascader id="job-category" v-model="directionPath" :options="directions"
            aria-label="职能方向" placeholder="专业大类 / 专业 / 方向" clearable filterable
            separator=" / " class="direction-picker" @change="selectDirection" />
        </div>
        <div class="filter-field">
          <label for="job-salary">日薪下限</label>
          <el-select id="job-salary" v-model="query.salaryMin" aria-label="日薪下限" placeholder="不限" clearable @change="search">
            <el-option label="150 元/天以上" :value="150" />
            <el-option label="200 元/天以上" :value="200" />
            <el-option label="250 元/天以上" :value="250" />
            <el-option label="300 元/天以上" :value="300" />
          </el-select>
        </div>
        <div class="filter-field">
          <label for="job-fresh">发布时间</label>
          <el-select id="job-fresh" v-model="query.freshDays" aria-label="发布时间" placeholder="不限时间" @change="search">
            <el-option label="近 7 天" :value="7" />
            <el-option label="近 30 天" :value="30" />
            <el-option label="近 90 天" :value="90" />
            <el-option label="不限时间" :value="0" />
          </el-select>
        </div>
      </div>
      <div class="filter-foot">
        <el-checkbox v-model="query.onlyWithSalary" @change="search">只看已标薪资</el-checkbox>
        <button v-if="filters.tags.length" class="tags-toggle" type="button" :aria-expanded="tagsOpen" aria-controls="job-skill-tags" @click="tagsOpen = !tagsOpen">
          <el-icon><PriceTag /></el-icon>
          {{ selectedTag ? '技能 · ' + selectedTag.name : '技能标签' }}
          <el-icon :class="{ 'chevron-up': tagsOpen }"><ArrowDown /></el-icon>
        </button>
      </div>
      <div v-show="tagsOpen" id="job-skill-tags" class="tag-row">
        <button v-for="t in filters.tags" :key="t.id" type="button" class="tag-pill"
          :class="{ active: query.tagId === t.id }" :aria-pressed="query.tagId === t.id" @click="pickTag(t.id)">
          {{ t.name }} <span>{{ t.useCount }}</span>
        </button>
      </div>
    </section>

    <section v-reveal class="results-column" aria-labelledby="job-results-title">
      <div class="results-heading">
        <h2 id="job-results-title">匹配岗位 <span>{{ loading && !jobs.length ? '—' : total.toLocaleString('zh-CN') }}</span></h2>
        <el-select v-model="query.sort" aria-label="排序方式" class="sort-select" @change="search">
          <el-option label="最新发布" value="latest" />
          <el-option label="薪资优先" value="salary" />
          <el-option label="最多人看" value="hot" />
        </el-select>
      </div>
      <div class="job-grid-wrap" :class="{ 'is-busy': loading && jobs.length }">
        <div class="load-rail" :class="{ active: loading }" aria-hidden="true"><span></span></div>
        <AsyncState
          :loading="loading && !jobs.length"
          :error="loadError"
          :empty="!jobs.length && !loading"
          variant="grid"
          :rows="3"
          empty-title="没有符合条件的岗位"
          empty-desc="换个城市、放宽薪资或清空关键词再试一次，筛选条件越少，能看到的岗位越多。"
          @retry="load"
        >
          <div class="job-grid stagger">
            <JobCard v-for="job in jobs" :key="job.id" :job="job" @open="openJob" @favorite="toggleFavorite" @apply="openApply" />
          </div>
        </AsyncState>
      </div>
      <div class="pager">
        <el-pagination
          v-model:current-page="query.page" :page-size="query.size" :total="total"
          layout="prev, pager, next, total" background @current-change="load"
        />
      </div>
    </section>
    <ApplyDialog v-model="applyOpen" :job="applyJob" @submitted="onApplied" />
  </div>
</template>

<script setup>
import { computed, onActivated, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowDown, PriceTag, Search, TopRight } from '@element-plus/icons-vue'
import AsyncState from '../components/ui/AsyncState.vue'
import JobCard from '../components/JobCard.vue'
import ApplyDialog from '../components/ApplyDialog.vue'
import { jobDirectionOptions } from '../data/jobDirections'
import { useCountUp } from '../composables/useCountUp'
import { actionApi, jobApi } from '../api'

const router = useRouter()

const syncSources = ref([])
const syncMessage = ref('')
async function showSyncTimes(event) {
  if (!event.target.open) return
  syncMessage.value = '正在获取更新时间…'
  try { syncSources.value = await jobApi.syncSources(); syncMessage.value = '' }
  catch { syncMessage.value = '暂时无法获取，重新展开可重试。' }
}
const loadError = ref(false)
let requestId = 0
const loading = ref(true)
const jobs = ref([])
const total = ref(0)
const overview = ref({})

// 首屏数字从 0 滚上去，比直接甩出一个静态数字更像"系统在算"
const jobCount = computed(() => overview.value.jobCount ?? 0)
const cityCount = computed(() => overview.value.cityCount ?? 0)
const mergedCount = computed(() => overview.value.mergedCount ?? 0)
const jobCountView = useCountUp(jobCount)
const cityCountView = useCountUp(cityCount)
const mergedCountView = useCountUp(mergedCount)
const fmt = (v) => Math.round(v).toLocaleString('zh-CN')
const jobCountText = computed(() => (overview.value.jobCount == null ? '—' : fmt(jobCountView.value)))
const cityCountText = computed(() => (overview.value.cityCount == null ? '—' : fmt(cityCountView.value)))
const mergedCountText = computed(() => fmt(mergedCountView.value))
const filters = reactive({ cities: [], tags: [] })
const directionPath = ref([])
const directions = ref(jobDirectionOptions())
let directionKeyword = null
let previousKeyword = ''
const tagsOpen = ref(false)
const selectedTag = computed(() => filters.tags.find(tag => tag.id === query.tagId))
const applyOpen = ref(false)
const applyJob = ref(null)

const query = reactive({
  keyword: '',
  city: '',
  category: '',
  tagId: null,
  salaryMin: null,
  onlyWithSalary: false,
  freshDays: 90,
  sort: 'latest',
  page: 1,
  size: 9
})

const load = async () => {
  const current = ++requestId
  loading.value = true
  loadError.value = false
  try {
    const data = await jobApi.list({ ...query })
    if (current !== requestId) return
    jobs.value = data.list
    total.value = data.total
  } catch {
    if (current === requestId) loadError.value = true
  } finally {
    if (current === requestId) loading.value = false
  }
}

const search = () => {
  query.page = 1
  load()
}

function selectDirection(path) {
  const [group, major, leaf] = path || []
  const branch = directions.value.find(item => item.value === group)?.children.find(item => item.value === major)
  const option = branch?.children?.find(item => item.value === leaf)
  if (directionKeyword !== null) query.keyword = previousKeyword
  directionKeyword = null
  query.category = branch?.category || ''
  query.tagId = option?.tagId ?? null
  if (option && !option.tagId) {
    previousKeyword = query.keyword
    directionKeyword = option.label
    query.keyword = option.label
  }
  search()
}

function editKeyword() {
  if (directionKeyword !== null) {
    directionKeyword = null
    directionPath.value = []
    query.category = ''
  }
}

const pickTag = (id) => {
  if (directionPath.value?.length === 3 && directionKeyword === null) directionPath.value = []
  query.tagId = query.tagId === id ? null : id
  search()
}

const openJob = (job) => router.push(`/jobs/${job.id}`)

const openApply = (job) => {
  applyJob.value = job
  applyOpen.value = true
}

const onApplied = (job) => {
  const target = jobs.value.find((j) => j.id === job.id)
  if (target) target.applied = true
}

const toggleFavorite = async (job) => {
  if (job.favorited) {
    await actionApi.unfavorite(job.id)
    job.favorited = false
    ElMessage.success('已取消收藏')
  } else {
    await actionApi.favorite(job.id)
    job.favorited = true
    ElMessage.success('已收藏')
  }
}

onActivated(load)

onMounted(async () => {
  const [f, o] = await Promise.all([jobApi.filters(), jobApi.overview()])
  filters.cities = f.cities
  directions.value = jobDirectionOptions(f.categories || [], f.allTags || f.tags)
  filters.tags = f.tags
  overview.value = o
})
</script>

<style scoped>
.jobs-page {
  --board-ink: #172d23;
  --board-paper: #ffffff;
  --board-rule: var(--line);
  --board-muted: #516156;
  container-type: inline-size;
}

.hero {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 26px 40px;
  padding: clamp(26px, 3.2vw, 40px);
  border-radius: var(--radius-lg);
  background: #14352a;
  color: #f3f6f1;
}
.hero .page-title {
  color: inherit;
  margin-bottom: 10px;
  font-size: clamp(30px, 3.2vw, 42px);
  font-weight: 600;
  line-height: 1.16;
  letter-spacing: -.035em;
}
.hero .page-desc {
  max-width: 46ch;
  margin-bottom: 0;
  color: #c2d2c5;
  font-size: 14px;
  line-height: 1.7;
}
.hero-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
.hero-link {
  display: inline-flex;
  min-height: 38px;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  border-radius: 8px;
  background: #f2a86b;
  color: #1d2b20;
  font-size: 13px;
  font-weight: 600;
  transition: background-color .16s ease, border-color .16s ease;
}
.hero-link:hover { background: #f7bd8c; }
.hero-link.is-ghost {
  background: transparent;
  border: 1px solid rgba(240, 246, 238, .24);
  color: #e6eee3;
}
.hero-link.is-ghost:hover { background: rgba(255, 255, 255, .06); border-color: rgba(240, 246, 238, .42); }
.hero-link:focus-visible { outline-color: #f2a86b; }
.hero-meta { display: flex; margin: 0; }
.hero-meta div {
  display: flex;
  flex-direction: column-reverse;
  gap: 6px;
  min-width: 84px;
  padding-right: clamp(16px, 2vw, 28px);
}
.hero-meta div + div {
  padding-left: clamp(16px, 2vw, 28px);
  border-left: 1px solid rgba(226, 236, 224, .16);
}
.hero-meta dt { color: #a9bcae; font-size: 11.5px; }
.hero-meta dd {
  margin: 0;
  font: 600 clamp(22px, 2.1vw, 30px)/1 var(--font-display);
  font-variant-numeric: tabular-nums;
  letter-spacing: -.03em;
}
.filter-section {
  margin: 18px 0 25px;
  padding: 15px 18px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: #ffffff;
  color: var(--board-ink);
}
.search-bar {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 4px 4px 4px 14px;
  background: #fcfcfa;
  border: 1px solid var(--line-strong);
  border-radius: 9px;
}
.search-bar:focus-within { border-color: #257451; box-shadow: 0 0 0 2px rgba(37,116,81,.13); }
.search-symbol { flex: none; font-size: 18px; color: var(--board-muted); }
.search-input { flex: 1; min-width: 0; }
.search-input :deep(.el-input__wrapper) { padding: 0; background: transparent; box-shadow: none; }
.search-input :deep(.el-input__inner) { font-size: 14px; }
.search-button { flex: none; height: 38px; padding: 0 19px; border-radius: 6px; }
.filter-row { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); margin-top: 14px; }
.filter-field { min-width: 0; padding: 0 14px; border-left: 1px solid var(--board-rule); }
.filter-field:first-child { padding-left: 0; border: 0; }
.filter-field:last-child { padding-right: 0; }
.filter-field label { color: var(--board-muted); font-size: 11px; }
.filter-field :deep(.el-select__wrapper) {
  min-height: 32px;
  padding-inline: 4px;
  border-radius: 4px;
  box-shadow: none;
  background: transparent;
}
.filter-field :deep(.el-select__wrapper:hover), .filter-field :deep(.el-select__wrapper.is-focused) {
  background: var(--brand-soft);
}
.filter-field :deep(.el-select__wrapper.is-focused) { outline: 2px solid var(--brand); }
.filter-field :deep(.el-select__selected-item) { color: var(--board-ink); font-size: 13px; font-weight: 550; }
.filter-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 7px;
  border-top: 1px solid var(--board-rule);
}
.filter-foot :deep(.el-checkbox__label) { font-size: 12px; }
.tags-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 32px;
  padding: 0 3px;
  border: 0;
  color: var(--board-muted);
  background: transparent;
  cursor: pointer;
  font-size: 12px;
}
.tags-toggle:hover { color: var(--brand); }
.chevron-up { transform: rotate(180deg); }
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-height: 175px;
  overflow-y: auto;
  padding: 8px 0;
}
.tag-pill {
  padding: 5px 10px;
  border: 1px solid var(--board-rule);
  border-radius: 6px;
  background: transparent;
  color: var(--board-muted);
  cursor: pointer;
  font-size: 12px;
}
.tag-pill span { font: 11px var(--font-mono); }
.tag-pill:hover, .tag-pill.active { background: var(--brand-soft); border-color: var(--brand); color: var(--brand-deep); }
.results-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.results-heading h2 { display: flex; align-items: baseline; gap: 10px; margin: 0; color: var(--board-ink); font-size: 21px; }
.results-heading h2 span { color: var(--board-muted); font: 500 14px var(--font-mono); }
.sort-select { width: 116px; }
.job-grid-wrap { position: relative; min-height: 180px; }
.job-grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 540px), 1fr)); transition: opacity .22s ease; }
.job-grid-wrap.is-busy .job-grid { opacity: .45; pointer-events: none; }

/* 翻页时不整块闪白，只在标题下方走一条细进度 */
.load-rail {
  position: absolute;
  top: -7px;
  left: 0;
  right: 0;
  height: 2px;
  border-radius: 99px;
  overflow: hidden;
  opacity: 0;
  transition: opacity .2s ease;
}
.load-rail.active { opacity: 1; }
.load-rail span {
  display: block;
  width: 36%;
  height: 100%;
  border-radius: inherit;
  background: var(--brand);
  animation: rail-slide 1.05s var(--ease-out) infinite;
}
@keyframes rail-slide {
  from { transform: translateX(-115%); }
  to { transform: translateX(330%); }
}
.pager { display: flex; justify-content: center; margin-top: 20px; }

@container (max-width: 580px) {
  .hero { gap: 22px; padding: 22px; }
  .hero .page-title { font-size: clamp(28px, 8vw, 36px); }
  .hero .page-desc { max-width: 16em; font-size: 13px; }
  .hero-meta div { min-width: auto; padding-right: 14px; }
  .hero-meta div + div { padding-left: 14px; }
  .hero-meta dt { font-size: 10px; }
  .filter-section { padding: 12px 12px 6px; margin: 12px 0 20px; }
  .filter-row { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 7px 0; }
  .filter-field:nth-child(odd) { padding-left: 0; border-left: 0; }
  .filter-field:nth-child(even) { padding-right: 0; }
  .tags-toggle, .filter-foot :deep(.el-checkbox), .hero-link { min-height: 42px; }
  .search-button { padding: 0 10px; }
  .results-heading h2 { font-size: 19px; }
}
.direction-picker { width:100%; min-width:0; }
.direction-picker,
.direction-picker :deep(.el-input),
.direction-picker :deep(.el-input__wrapper),
.direction-picker :deep(.el-input__wrapper:hover),
.direction-picker :deep(.el-input__wrapper.is-focus) {
  padding-inline: 4px;
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}
.source-times{margin-top:16px;color:var(--text-sub);font-size:13px}.source-times summary{cursor:pointer;width:fit-content}
</style>
