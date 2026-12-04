<template>
  <div class="page">
    <PageHeader
      title="为我推荐"
      desc="按你的简历和目标给每个岗位打分，再排序。权重可以自己调，看看结果怎么变。"
      kicker="Matching"
    >
      <template #actions>
        <el-button plain :icon="Refresh" @click="resetWeights">恢复默认权重</el-button>
      </template>
    </PageHeader>

    <div class="layout">
      <aside class="weight-col">
        <SectionCard title="权重设置" hint="权重会自动归一化到 100 分，不用凑整" class="weight-card">
          <div v-for="w in weightItems" :key="w.key" class="weight-item">
            <div class="weight-top">
              <span class="weight-name">{{ w.label }}</span>
              <span class="weight-val">{{ weights[w.key] }}</span>
            </div>
            <el-slider
              v-model="weights[w.key]"
              :min="0"
              :max="50"
              :step="1"
              :show-tooltip="false"
              size="small"
              @change="debouncedReload"
            />
          </div>

          <el-button type="primary" class="recalc-btn" @click="load">重新计算推荐</el-button>

          <div class="tip-box">
            <p class="tip-title">试试这样演示</p>
            <p class="tip-text">
              把「技能」拉到 10、把「城市」拉到 60，排名会立刻变化——这就是加权模型和死板筛选的区别。
            </p>
          </div>
        </SectionCard>
      </aside>

      <section class="list-col">
        <AsyncState
          :loading="loading"
          :error="error"
          :empty="!jobs.length && !loading"
          variant="list"
          :rows="4"
          empty-title="还没有推荐结果"
          empty-desc="先去「我的简历」补上技能和期望方向，推荐才有依据。"
          @retry="load"
        >
          <template #empty-action>
            <el-button type="primary" plain @click="$router.push('/profile')">去完善简历</el-button>
          </template>

          <div class="rec-list stagger">
            <div v-for="(job, idx) in jobs" :key="job.id" class="rec-item">
              <JobCard
                :job="job"
                @open="openJob"
                @favorite="toggleFavorite"
                @apply="openApply"
              >
                <template #lead>
                  <span class="rank" :class="`rank-${idx + 1}`">{{ idx + 1 }}</span>
                </template>
                <template v-if="job.reasons && job.reasons.length" #footer>
                  <div class="rec-reasons">
                    <span class="reason-label">推荐理由</span>
                    <span v-for="r in job.reasons" :key="r" class="reason-chip">{{ r }}</span>
                  </div>
                </template>
              </JobCard>
            </div>
          </div>
        </AsyncState>
      </section>
    </div>

    <ApplyDialog v-model="applyOpen" :job="applyJob" @submitted="onApplied" />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import AsyncState from '../components/ui/AsyncState.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import SectionCard from '../components/ui/SectionCard.vue'
import JobCard from '../components/JobCard.vue'
import ApplyDialog from '../components/ApplyDialog.vue'
import { actionApi, jobApi } from '../api'

const router = useRouter()
const loading = ref(true)
const error = ref(false)
const jobs = ref([])
const applyOpen = ref(false)
const applyJob = ref(null)

const defaults = { skill: 40, city: 15, salary: 15, days: 10, fresh: 10, heat: 10 }
const weights = reactive({ ...defaults })

const weightItems = [
  { key: 'skill', label: '技能匹配' },
  { key: 'city', label: '城市' },
  { key: 'salary', label: '薪资' },
  { key: 'days', label: '出勤天数' },
  { key: 'fresh', label: '新鲜度' },
  { key: 'heat', label: '热度' }
]

let timer = null
const debouncedReload = () => {
  clearTimeout(timer)
  timer = setTimeout(load, 320)
}

const load = async () => {
  loading.value = true
  error.value = false
  try {
    jobs.value = await jobApi.recommend({
      limit: 12,
      wSkill: weights.skill,
      wCity: weights.city,
      wSalary: weights.salary,
      wDays: weights.days,
      wFresh: weights.fresh,
      wHeat: weights.heat
    })
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}

const resetWeights = () => {
  Object.assign(weights, defaults)
  load()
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
  } else {
    await actionApi.favorite(job.id)
    job.favorited = true
  }
  ElMessage.success(job.favorited ? '已收藏' : '已取消收藏')
}

onMounted(load)
</script>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 288px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.weight-col {
  position: sticky;
  top: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.weight-card {
  position: sticky;
  top: 16px;
}

.weight-item {
  margin-bottom: 8px;
}

.weight-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 12.5px;
  color: var(--text-sub);
}

.weight-name {
  letter-spacing: 0.01em;
}

.weight-val {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 500;
  color: var(--brand-deep);
}

.weight-card :deep(.el-slider) {
  --el-slider-height: 4px;
  --el-slider-button-size: 14px;
}

.recalc-btn {
  width: 100%;
  margin-top: 10px;
}

.tip-box {
  margin-top: 18px;
  padding: 13px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--line);
}

.tip-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--brand-deep);
}

.tip-text {
  margin: 0;
  font-size: 12px;
  line-height: 1.85;
  color: var(--text-sub);
}

.rec-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rec-item {
  display: block;
}

.rank {
  display: grid;
  place-items: center;
  flex: none;
  align-self: center;
  width: 27px;
  height: 27px;
  border-radius: 8px;
  background: var(--surface-muted);
  color: var(--text-sub);
  border: 1px solid var(--line);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 500;
}

.rank-1 {
  background: var(--brand);
  border-color: var(--brand);
  color: #ffffff;
}

.rank-2 {
  background: #f7efe2;
  border-color: #e8d6bb;
  color: #7d4a1d;
}

.rank-3 {
  background: var(--mint-soft);
  border-color: var(--line);
  color: #395342;
}

.rec-reasons {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 13px;
  padding-top: 11px;
  border-top: 1px solid var(--line-soft);
}

.reason-label {
  font-size: 11px;
  color: var(--text-hint);
}

.reason-chip {
  padding: 3px 9px;
  border-radius: 20px;
  background: #eaf0eb;
  border: 1px solid #dde7db;
  color: #40684e;
  font-size: 11.5px;
}

@media (max-width: 980px) {
  .layout {
    grid-template-columns: 1fr;
  }
  .weight-card {
    position: static;
  }
}
</style>
