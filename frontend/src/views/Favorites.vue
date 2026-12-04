<template>
  <div class="page">
    <PageHeader title="我的收藏" desc="岗位、编程题、八股题都收在这里，回头一个地方就能找回来。" kicker="Collection">
      <template #meta>
        <p class="count-line">
          岗位 <b>{{ jobs.length }}</b> 个 · 编程题 <b>{{ codingFavorites.length }}</b> 道 · 八股题 <b>{{ recallCount }}</b> 道
        </p>
      </template>
      <template #actions>
        <el-button plain :icon="Search" @click="$router.push('/jobs')">去岗位广场</el-button>
      </template>
    </PageHeader>

    <div class="fav-tabs" role="tablist" aria-label="收藏分类">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        role="tab"
        :aria-selected="activeTab === tab.id"
        :class="{ active: activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}<span>{{ tab.count }}</span>
      </button>
    </div>

    <!-- 岗位收藏 -->
    <section v-if="activeTab === 'jobs'" class="fav-panel">
      <AsyncState
        :loading="loading"
        :error="error"
        :empty="!jobs.length"
        variant="grid"
        :rows="3"
        empty-title="还没有收藏岗位"
        empty-desc="在岗位广场点卡片右下角的星标，就能先存下来，之后在这里横向比较。"
        @retry="load"
      >
        <template #empty-action>
          <el-button type="primary" plain :icon="Search" @click="$router.push('/jobs')">去逛逛</el-button>
        </template>

        <div class="job-grid stagger">
          <JobCard
            v-for="job in jobs"
            :key="job.id"
            :job="job"
            @open="openJob"
            @favorite="toggleFavorite"
            @apply="openApply"
          />
        </div>
      </AsyncState>
    </section>

    <!-- 在线编程收藏 -->
    <section v-else-if="activeTab === 'coding'" class="fav-panel">
      <div v-if="codingFavorites.length" class="coding-list">
        <article v-for="item in codingFavorites" :key="item.id" class="coding-item">
          <div class="coding-copy">
            <span class="coding-tag">{{ item.category }} · {{ item.difficulty }}</span>
            <strong>{{ item.title }}</strong>
          </div>
          <div class="coding-actions">
            <el-button size="small" type="primary" plain @click="openCoding(item.id)">继续练习</el-button>
            <button class="link-btn" type="button" @click="removeCoding(item.id)">取消收藏</button>
          </div>
        </article>
      </div>
      <div v-else class="empty-state">
        <p>还没有收藏编程题</p>
        <span>在「在线编程」打开任意一道题，点标题右边的「☆ 收藏」，就会出现在这里。</span>
        <el-button type="primary" plain @click="$router.push('/coding')">去在线编程</el-button>
      </div>
    </section>

    <!-- 八股题收藏 -->
    <section v-else class="fav-panel">
      <div v-if="recallCount" class="recall-card">
        <div class="recall-copy">
          <span class="recall-kicker">八股收藏</span>
          <strong>{{ recallCount }} 道题</strong>
          <p>收藏的题目按专题归在题库的「题目收藏」里，可以直接一轮刷完。</p>
        </div>
        <el-button type="primary" plain @click="$router.push('/practice/favorites')">打开题目收藏</el-button>
      </div>
      <div v-else class="empty-state">
        <p>还没有收藏八股题</p>
        <span>在「计算机八股练习」里点题目旁边的「收藏」，攒够了就能在这里集中复习。</span>
        <el-button type="primary" plain @click="$router.push('/practice')">去八股练习</el-button>
      </div>
    </section>

    <ApplyDialog v-model="applyOpen" :job="applyJob" @submitted="onApplied" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import AsyncState from '../components/ui/AsyncState.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import JobCard from '../components/JobCard.vue'
import ApplyDialog from '../components/ApplyDialog.vue'
import { actionApi } from '../api'
import { userStore } from '../store/user'
import { codingProblems } from '../data/coding-problems'

const router = useRouter()
const loading = ref(true)
const error = ref(false)
const jobs = ref([])
const applyOpen = ref(false)
const applyJob = ref(null)
const activeTab = ref('jobs')

const codingFavoriteMetaKey = 'coding-favorites-meta'
const codingFavoriteIds = ref([])
const codingMeta = ref({})
const recallCount = ref(0)

// 八股收藏的 key 长这样：shizhi-cs-recall-v1:<用户>:favorite:<题目 id>
const recallPrefix = 'shizhi-cs-recall-v1:' + (userStore.user?.username ?? userStore.user?.id ?? 'local') + ':favorite:'

const loadCoding = () => {
  let ids = []
  try {
    ids = JSON.parse(localStorage.getItem('coding-favorites') || '[]')
  } catch {
    ids = []
  }
  let meta = {}
  try {
    meta = JSON.parse(localStorage.getItem(codingFavoriteMetaKey) || '{}')
  } catch {
    meta = {}
  }
  codingFavoriteIds.value = Array.isArray(ids) ? ids : []
  codingMeta.value = meta && typeof meta === 'object' ? meta : {}
  recallCount.value = countRecall()
}

const countRecall = () => {
  let total = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(recallPrefix) && localStorage.getItem(key) === '1') total += 1
    }
  } catch {
    return 0
  }
  return total
}

// 优先用收藏时存的摘要，早期只存了 id 的老数据从题库里补标题
const codingFavorites = computed(() =>
  codingFavoriteIds.value.map((id) => {
    const saved = codingMeta.value[id]
    const problem = codingProblems.find((item) => item.id === id)
    return {
      id,
      title: saved?.title || problem?.title || '练习 ' + id,
      category: saved?.category || problem?.category || '编程练习',
      difficulty: saved?.difficulty || problem?.difficulty || '入门'
    }
  })
)

const tabs = computed(() => [
  { id: 'jobs', label: '岗位收藏', count: jobs.value.length },
  { id: 'coding', label: '在线编程', count: codingFavorites.value.length },
  { id: 'recall', label: '八股题', count: recallCount.value }
])

const load = async () => {
  loading.value = true
  error.value = false
  try {
    jobs.value = await actionApi.favorites()
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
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
  await actionApi.unfavorite(job.id)
  ElMessage.success('已取消收藏')
  load()
}

const openCoding = (id) => router.push({ path: '/coding', query: { problem: id } })

const removeCoding = (id) => {
  const next = codingFavoriteIds.value.filter((item) => item !== id)
  codingFavoriteIds.value = next
  const meta = { ...codingMeta.value }
  delete meta[id]
  codingMeta.value = meta
  try {
    localStorage.setItem('coding-favorites', JSON.stringify(next))
    localStorage.setItem(codingFavoriteMetaKey, JSON.stringify(meta))
  } catch {
    ElMessage.warning('当前浏览器无法保存收藏')
  }
  ElMessage.success('已取消收藏')
}

onMounted(() => {
  loadCoding()
  load()
})
</script>

<style scoped>
.count-line {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  margin: 10px 0 0;
  color: var(--text-hint);
  font-size: 12.5px;
}
.count-line b {
  color: var(--brand-deep);
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 600;
}

.fav-tabs {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  margin-bottom: 16px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface-muted);
}
.fav-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 15px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--text-hint);
  font-size: 12.5px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}
.fav-tabs button span {
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(25, 85, 66, 0.08);
  font-size: 11px;
}
.fav-tabs button.active {
  background: #fff;
  color: var(--brand-deep);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(36, 55, 31, 0.08);
}
.fav-tabs button.active span {
  background: var(--brand-soft);
}

.fav-panel {
  min-height: 200px;
}

.job-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
  gap: 14px;
}

.coding-list {
  display: grid;
  gap: 10px;
}
.coding-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fffefb;
}
.coding-copy {
  display: grid;
  gap: 5px;
  min-width: 0;
}
.coding-tag {
  color: var(--text-hint);
  font-size: 11px;
}
.coding-copy strong {
  color: var(--text-main);
  font-size: 14px;
  font-weight: 650;
}
.coding-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
}
.link-btn {
  border: 0;
  background: transparent;
  color: var(--text-hint);
  font-size: 12px;
  cursor: pointer;
}
.link-btn:hover {
  color: #c0603f;
}

.recall-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 18px 20px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface-muted);
}
.recall-copy {
  display: grid;
  gap: 6px;
}
.recall-kicker {
  color: var(--mint);
  font-size: 11px;
  letter-spacing: 0.11em;
  text-transform: uppercase;
}
.recall-copy strong {
  color: var(--brand-deep);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 650;
}
.recall-copy p {
  margin: 0;
  color: var(--text-hint);
  font-size: 12.5px;
}

.empty-state {
  display: grid;
  justify-items: start;
  gap: 10px;
  padding: 30px 22px;
  border: 1px dashed var(--line);
  border-radius: 14px;
  background: var(--surface-muted);
}
.empty-state p {
  margin: 0;
  color: var(--text-main);
  font-size: 14px;
  font-weight: 600;
}
.empty-state span {
  color: var(--text-hint);
  font-size: 12.5px;
  line-height: 1.7;
}

@media (max-width: 700px) {
  .fav-tabs {
    display: flex;
    width: 100%;
  }
  .fav-tabs button {
    flex: 1;
    justify-content: center;
  }
  .coding-item,
  .recall-card {
    flex-direction: column;
    align-items: flex-start;
  }
  .job-grid {
    grid-template-columns: 1fr;
  }
}
</style>
