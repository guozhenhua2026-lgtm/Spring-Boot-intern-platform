<template>
  <div class="page">
    <PageHeader
      title="招聘日程"
      desc="按发布日期浏览在招实习岗位，订阅你关注的城市和关键词。"
      kicker="Timeline"
    >
      <template #actions>
        <el-button type="primary" :icon="Bell" @click="openSubscriptionDialog">设置岗位提醒</el-button>
      </template>
    </PageHeader>

    <div class="schedule-layout">
      <aside class="schedule-sidebar">
        <section class="card filter-card">
          <div class="section-heading">
            <h2>筛选机会</h2>
            <button v-if="hasFilters" class="reset-link" type="button" @click="resetFilters">重置</button>
          </div>

          <el-input
            v-model="query.keyword"
            clearable
            :prefix-icon="Search"
            placeholder="搜索岗位或公司"
            aria-label="搜索岗位或公司"
            @keyup.enter="search"
            @clear="search"
          >
            <template #append><el-button :icon="Search" aria-label="搜索" @click="search" /></template>
          </el-input>

          <label class="filter-label" for="schedule-city">工作城市</label>
          <el-select id="schedule-city" v-model="query.city" clearable placeholder="全部城市" @change="search">
            <el-option v-for="city in filters.cities" :key="city" :label="city" :value="city" />
          </el-select>

          <label class="filter-label" for="schedule-category">职能方向</label>
          <el-select id="schedule-category" v-model="query.category" clearable placeholder="全部方向" @change="search">
            <el-option v-for="category in filters.categories" :key="category" :label="category" :value="category" />
          </el-select>

          <div class="date-filter">
            <span class="filter-label">发布时间</span>
            <div class="range-options" role="group" aria-label="按发布时间筛选">
              <button
                v-for="range in ranges"
                :key="range.days"
                type="button"
                class="range-option"
                :class="{ active: query.freshDays === range.days }"
                :aria-pressed="query.freshDays === range.days"
                @click="setRange(range.days)"
              >
                {{ range.label }}
              </button>
            </div>
          </div>

        </section>

        <section class="card reminders-card">
          <div class="section-heading">
            <div>
              <h2>我的岗位提醒</h2>
              <p class="section-subtitle">有新岗位时站内通知</p>
            </div>
            <el-button circle plain :icon="Plus" aria-label="新增岗位提醒" @click="openSubscriptionDialog" />
          </div>

          <div v-if="subscriptions.length" class="subscription-list">
            <article v-for="item in subscriptions" :key="item.id" class="subscription-item">
              <div class="subscription-icon"><el-icon><Bell /></el-icon></div>
              <div class="subscription-copy">
                <strong>{{ item.keyword || '不限岗位关键词' }}</strong>
                <span>{{ item.city || '全部城市' }}<template v-if="item.salaryMin"> · 日薪 ≥ {{ item.salaryMin }} 元</template></span>
              </div>
              <el-button
                text
                class="remove-subscription"
                :aria-label="`删除${item.keyword || '岗位'}提醒`"
                @click="removeSubscription(item)"
              >
                <el-icon><Close /></el-icon>
              </el-button>
            </article>
          </div>
          <el-empty v-else description="还没有岗位提醒" :image-size="64">
            <el-button type="primary" plain size="small" @click="openSubscriptionDialog">添加提醒</el-button>
          </el-empty>
        </section>
      </aside>

      <section class="schedule-main">
        <div class="list-heading">
          <div>
            <h2>{{ total }} <span>条匹配机会</span></h2>
          </div>
        </div>

        <div v-loading="loading" class="schedule-results">
          <template v-if="groups.length">
            <section v-for="group in groups" :key="group.key" class="day-group">
              <div class="day-heading">
                <span class="day-marker"><span></span></span>
                <h3>{{ group.label }}</h3>
                <span class="day-count">本页 {{ group.jobs.length }} 个岗位</span>
              </div>
              <div class="job-grid stagger">
                <JobCard
                  v-for="job in group.jobs"
                  :key="job.id"
                  :job="job"
                  @open="openJob"
                  @favorite="toggleFavorite"
                  @apply="openApply"
                />
              </div>
            </section>
          </template>
          <el-empty v-else-if="!loading" description="这个时间范围内没有匹配的岗位，试试调整筛选条件" />
        </div>

        <div v-if="total > query.size" class="pager">
          <el-pagination
            v-model:current-page="query.page"
            :page-size="query.size"
            :total="total"
            layout="prev, pager, next, total"
            background
            @current-change="load"
          />
        </div>
      </section>
    </div>

    <ApplyDialog v-model="applyOpen" :job="applyJob" @submitted="onApplied" />

    <el-dialog v-model="subscriptionOpen" title="设置岗位提醒" width="min(480px, calc(100vw - 32px))">
      <p class="dialog-intro">每天上午 9 点汇总过去 24 小时发布的匹配岗位，有结果时发送站内通知。</p>
      <el-form label-position="top">
        <el-form-item label="关键词">
          <el-input v-model="subscriptionForm.keyword" clearable maxlength="100" placeholder="岗位名称或描述中的关键词" />
        </el-form-item>
        <el-form-item label="工作城市">
          <el-select v-model="subscriptionForm.city" clearable filterable placeholder="全部城市" style="width: 100%">
            <el-option v-for="city in filters.cities" :key="city" :label="city" :value="city" />
          </el-select>
        </el-form-item>
        <el-form-item label="日薪下限">
          <el-input-number v-model="subscriptionForm.salaryMin" :min="0" :step="50" :step-strictly="false" controls-position="right" />
          <span class="salary-unit">元/天，0 表示不限</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="subscriptionOpen = false">取消</el-button>
        <el-button type="primary" :loading="savingSubscription" @click="saveSubscription">保存提醒</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Bell, Close, Plus, Search } from '@element-plus/icons-vue'
import ApplyDialog from '../components/ApplyDialog.vue'
import JobCard from '../components/JobCard.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import { actionApi, jobApi } from '../api'

const router = useRouter()
const loading = ref(false)
const savingSubscription = ref(false)
const subscriptionOpen = ref(false)
const applyOpen = ref(false)
const jobs = ref([])
const total = ref(0)
const applyJob = ref(null)
const subscriptions = ref([])
const filters = reactive({ cities: [], categories: [] })
const query = reactive({ keyword: '', city: '', category: '', freshDays: 0, sort: 'latest', page: 1, size: 18 })
const subscriptionForm = reactive({ keyword: '', city: '', salaryMin: 0 })

const ranges = [
  { label: '24 小时', days: 1 },
  { label: '近 7 天', days: 7 },
  { label: '全部时间', days: 0 }
]

const hasFilters = computed(() => Boolean(query.keyword || query.city || query.category || query.freshDays))

const groups = computed(() => {
  const byDate = new Map()
  for (const job of jobs.value) {
    const date = job.publishTime?.slice(0, 10) || 'undated'
    if (!byDate.has(date)) {
      byDate.set(date, { key: date, label: date === 'undated' ? '发布日期未标注' : formatDateLabel(date), jobs: [] })
    }
    byDate.get(date).jobs.push(job)
  }
  return [...byDate.values()]
})

const formatDateLabel = (dateText) => {
  const today = new Date()
  const date = new Date(`${dateText}T00:00:00`)
  const diff = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - date) / 86400000)
  if (diff === 0) return `今天 · ${dateText}`
  if (diff === 1) return `昨天 · ${dateText}`
  return dateText
}

let latestRequest = 0
const load = async () => {
  const request = ++latestRequest
  loading.value = true
  try {
    const result = await jobApi.list({ ...query })
    if (request !== latestRequest) return
    jobs.value = result.list || []
    total.value = result.total || 0
  } finally {
    if (request === latestRequest) loading.value = false
  }
}

const search = () => {
  query.page = 1
  load()
}

const setRange = (days) => {
  query.freshDays = days
  search()
}

const resetFilters = () => {
  query.keyword = ''
  query.city = ''
  query.category = ''
  query.freshDays = 0
  search()
}

const openJob = (job) => router.push(`/jobs/${job.id}`)
const openApply = (job) => {
  applyJob.value = job
  applyOpen.value = true
}

const onApplied = (job) => {
  const target = jobs.value.find((item) => item.id === job.id)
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

const openSubscriptionDialog = () => {
  subscriptionForm.keyword = query.keyword
  subscriptionForm.city = query.city
  subscriptionForm.salaryMin = 0
  subscriptionOpen.value = true
}

const saveSubscription = async () => {
  const keyword = subscriptionForm.keyword.trim()
  const city = subscriptionForm.city || ''
  const salaryMin = subscriptionForm.salaryMin || null
  const duplicate = subscriptions.value.some((item) =>
    (item.keyword || '') === keyword && (item.city || '') === city && (item.salaryMin || null) === salaryMin
  )
  if (duplicate) {
    ElMessage.info('这条岗位提醒已经存在')
    return
  }

  savingSubscription.value = true
  try {
    await actionApi.saveSubscription({ keyword, city, salaryMin })
    subscriptions.value = await actionApi.subscriptions()
    subscriptionOpen.value = false
    ElMessage.success('岗位提醒已保存')
  } finally {
    savingSubscription.value = false
  }
}

const removeSubscription = async (item) => {
  try {
    await ElMessageBox.confirm('删除后将不再收到这条岗位提醒。', '删除岗位提醒', {
      confirmButtonText: '删除提醒',
      cancelButtonText: '保留',
      type: 'warning'
    })
    await actionApi.deleteSubscription(item.id)
    subscriptions.value = subscriptions.value.filter((subscription) => subscription.id !== item.id)
    ElMessage.success('岗位提醒已删除')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') throw error
  }
}

onMounted(async () => {
  const [availableFilters, savedSubscriptions] = await Promise.all([
    jobApi.filters(),
    actionApi.subscriptions()
  ])
  filters.cities = availableFilters.cities || []
  filters.categories = availableFilters.categories || []
  subscriptions.value = savedSubscriptions || []
  await load()
})
</script>

<style scoped>
.day-marker span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brand);
  box-shadow: 0 0 0 4px rgba(43, 97, 68, 0.1);
}

.schedule-layout {
  display: grid;
  grid-template-columns: minmax(250px, 290px) minmax(0, 1fr);
  align-items: start;
  gap: 24px;
}

.schedule-sidebar {
  display: grid;
  gap: 16px;
  position: sticky;
  top: 18px;
}

.filter-card,
.reminders-card {
  padding: 20px;
  box-shadow: var(--shadow-1);
}

.section-heading,
.list-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.section-heading {
  margin-bottom: 17px;
}

.section-heading h2,
.list-heading h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.025em;
}

.reset-link {
  padding: 4px 0;
  border: 0;
  background: none;
  color: var(--brand);
  font-size: 12px;
  cursor: pointer;
}

.reset-link:hover {
  color: var(--brand-deep);
}

.filter-label {
  display: block;
  margin: 17px 0 7px;
  color: var(--text-sub);
  font-size: 12px;
}

.date-filter {
  margin-top: 17px;
}

.date-filter .filter-label {
  margin: 0 0 8px;
}

.range-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.range-option {
  min-height: 34px;
  padding: 5px 6px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card-bg);
  color: var(--text-sub);
  font-size: 11.5px;
  text-align: center;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease,
    transform 0.24s var(--spring);
}

.range-option:hover {
  border-color: #a6b7a0;
  color: var(--brand-deep);
  transform: translateY(-1px);
}

.range-option.active {
  border-color: #9db29d;
  background: var(--brand-soft);
  color: var(--brand-deep);
  font-weight: 600;
}


.section-subtitle {
  margin: 4px 0 0;
  color: var(--text-hint);
  font-size: 11px;
}

.reminders-card .section-heading {
  margin-bottom: 12px;
}

.subscription-list {
  display: grid;
  gap: 7px;
}

.subscription-item {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 9px 6px;
  border-top: 1px solid var(--line-soft);
}

.subscription-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 9px;
  background: var(--brand-soft);
  color: var(--brand);
}

.subscription-copy {
  display: grid;
  gap: 3px;
  flex: 1;
  min-width: 0;
}

.subscription-copy strong,
.subscription-copy span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subscription-copy strong {
  color: var(--text-main);
  font-size: 12px;
  font-weight: 600;
}

.subscription-copy span {
  color: var(--text-hint);
  font-size: 11px;
}

.remove-subscription {
  flex: none;
  color: var(--text-hint);
}

.remove-subscription:hover {
  color: var(--danger);
}

.schedule-main {
  min-width: 0;
}

.list-heading {
  min-height: 58px;
  margin: 0 2px 14px;
}


.list-heading h2 span {
  margin-left: 4px;
  color: var(--text-sub);
  font-family: var(--font-text);
  font-size: 14px;
  font-weight: 400;
}

.schedule-results {
  min-height: 240px;
}

.day-group {
  position: relative;
  padding: 0 0 20px 19px;
}

.day-group::before {
  position: absolute;
  top: 17px;
  bottom: -3px;
  left: 4px;
  width: 1px;
  background: var(--line);
  content: '';
}

.day-group:last-child::before {
  display: none;
}

.day-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 28px;
  margin-bottom: 10px;
}

.day-marker {
  position: absolute;
  left: 0;
  display: grid;
  place-items: center;
  width: 10px;
  height: 10px;
  background: var(--page-bg);
}

.day-marker span {
  width: 7px;
  height: 7px;
  box-shadow: none;
}

.day-heading h3 {
  margin: 0;
  color: var(--brand-deep);
  font-size: 13px;
  font-weight: 600;
}

.day-count {
  color: var(--text-hint);
  font-size: 11px;
}

.job-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
}

.pager {
  display: flex;
  justify-content: center;
  margin-top: 8px;
}

.dialog-intro {
  margin: -4px 0 20px;
  color: var(--text-sub);
  font-size: 13px;
  line-height: 1.7;
}

.salary-unit {
  margin-left: 10px;
  color: var(--text-hint);
  font-size: 12px;
}

@media (max-width: 1050px) {
  .schedule-layout {
    grid-template-columns: minmax(230px, 270px) minmax(0, 1fr);
    gap: 18px;
  }

  .hero-side {
    gap: 16px;
  }
}

@media (max-width: 1050px) {
  .schedule-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }

  .schedule-sidebar {
    position: static;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }

  .schedule-hero {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
    padding: 22px 18px;
  }

  .hero-side {
    width: 100%;
    justify-content: space-between;
  }
}

@media (max-width: 520px) {
  .schedule-sidebar {
    grid-template-columns: minmax(0, 1fr);
  }

  .hero-side :deep(.el-button) {
    flex: 1;
  }

  .day-group {
    padding-left: 16px;
  }

  .list-heading h2 {
    font-size: 17px;
  }
}
</style>
