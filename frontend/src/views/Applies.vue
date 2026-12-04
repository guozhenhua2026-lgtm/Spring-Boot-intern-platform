<template>
  <div class="page">
    <PageHeader
      title="投递记录"
      desc="这里存的是你自己留的底：当时的简历摘要和自荐语。平台不代企业收简历，点每行的「官网」去企业官网正式投递才算送达。"
      kicker="Applications"
    >
      <template #actions>
        <el-button plain :icon="Refresh" @click="load">刷新</el-button>
      </template>
    </PageHeader>

    <div class="top-grid">
      <SectionCard title="投递进度" hint="按状态累计的转化漏斗">
        <div v-show="hasData" ref="chartRef" class="chart"></div>
        <EmptyState
          v-if="!hasData"
          :icon="TrendCharts"
          title="还没有漏斗数据"
          description="先记一条投递，进度就会在这里长出来。"
        />
      </SectionCard>

      <SectionCard title="状态概览" hint="更新状态后即时反映">
        <div class="stat-grid">
          <StatTile
            v-for="s in statusCards"
            :key="s.value"
            tone="plain"
            :label="s.label"
            :value="funnel[s.value] || 0"
            suffix="个"
          />
        </div>
        <p class="rate-line">
          <span>面试转化率</span>
          <b>{{ interviewRate }}%</b>
          <span class="rate-note">面试数 / 已记录数</span>
        </p>
      </SectionCard>
    </div>

    <SectionCard title="明细" class="table-card">
      <AsyncState
        :loading="loading"
        :error="error"
        :empty="!list.length && !loading"
        variant="list"
        :rows="4"
        empty-title="还没有投递记录"
        empty-desc="去岗位广场点卡片上的「投递」，这里就会多一行，方便你回头跟进。"
        @retry="load"
      >
        <template #empty-action>
          <el-button type="primary" plain @click="$router.push('/jobs')">去岗位广场</el-button>
        </template>

        <el-table :data="list" style="width: 100%">
          <el-table-column label="岗位" min-width="220">
            <template #default="{ row }">
              <div class="job-cell" @click="openJob(row.job)">
                <p class="job-title">
                  {{ row.job?.title || '岗位已下架' }}
                  <el-tag
                    v-if="row.job && row.job.status === 0"
                    size="small"
                    type="info"
                    effect="plain"
                  >源站已撤下</el-tag>
                </p>
                <p class="job-sub">{{ row.job?.companyName }} · {{ row.job?.city }}</p>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="薪资" width="120">
            <template #default="{ row }">
              <span class="nowrap">{{ row.job?.salaryText || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="投递时间" width="150">
            <template #default="{ row }">{{ (row.applyTime || '').replace('T', ' ').slice(0, 16) }}</template>
          </el-table-column>
          <el-table-column label="投递材料" width="100">
            <template #default="{ row }">
              <el-popover
                v-if="row.coverLetter || row.resumeSnapshot || row.contact"
                width="320"
                trigger="click"
              >
                <template #reference>
                  <el-link type="primary" :underline="false">查看</el-link>
                </template>
                <p class="pop-label">简历摘要</p>
                <p class="pop-text">{{ row.resumeSnapshot || '未填写简历' }}</p>
                <p class="pop-label">联系方式</p>
                <p class="pop-text">{{ row.contact || '未填写' }}</p>
                <p class="pop-label">自荐语</p>
                <p class="pop-text">{{ row.coverLetter || '未填写' }}</p>
              </el-popover>
              <span v-else class="hint">—</span>
            </template>
          </el-table-column>
          <el-table-column label="进展" width="150">
            <template #default="{ row }">
              <el-select
                :model-value="row.status"
                size="small"
                @change="(v) => changeStatus(row, v)"
              >
                <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="备注" min-width="160">
            <template #default="{ row }">
              <el-input
                :model-value="row.remark"
                size="small"
                placeholder="记点东西"
                @blur="(e) => saveRemark(row, e.target.value)"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="130" align="right">
            <template #default="{ row }">
              <el-link
                v-if="row.job?.careerUrl || row.job?.officialUrl"
                type="primary"
                :underline="false"
                class="op-link"
                @click="openSource(row.job)"
              >官网</el-link>
              <el-link
                v-else-if="row.job?.sourceUrl"
                type="info"
                :underline="false"
                class="op-link"
                @click="openSource(row.job)"
              >原帖</el-link>
              <el-link type="danger" :underline="false" @click="remove(row)">删除</el-link>
            </template>
          </el-table-column>
        </el-table>
      </AsyncState>
    </SectionCard>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, TrendCharts } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import AsyncState from '../components/ui/AsyncState.vue'
import EmptyState from '../components/ui/EmptyState.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import SectionCard from '../components/ui/SectionCard.vue'
import StatTile from '../components/ui/StatTile.vue'
import { actionApi } from '../api'

const router = useRouter()
const loading = ref(true)
const error = ref(false)
const list = ref([])
const funnel = ref({})
const chartRef = ref(null)
let chart = null

const statusOptions = [
  { value: 'SUBMITTED', label: '待正式投递' },
  { value: 'VIEWED', label: '已查看' },
  { value: 'INTERVIEW', label: '面试中' },
  { value: 'OFFER', label: '已录用' },
  { value: 'REJECTED', label: '已拒绝' }
]

const statusCards = statusOptions.slice(0, 4)

const hasData = computed(() => Object.values(funnel.value || {}).some((v) => v > 0))

const interviewRate = computed(() => {
  const f = funnel.value || {}
  const total =
    (f.SUBMITTED || 0) + (f.VIEWED || 0) + (f.INTERVIEW || 0) + (f.OFFER || 0)
  if (!total) return 0
  return Math.round((((f.INTERVIEW || 0) + (f.OFFER || 0)) / total) * 100)
})

const load = async () => {
  loading.value = true
  error.value = false
  try {
    const [data, f] = await Promise.all([actionApi.applies(), actionApi.funnel()])
    list.value = data
    funnel.value = f
    await nextTick()
    renderChart()
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}

const renderChart = () => {
  if (!chartRef.value || !hasData.value) return
  if (!chart) chart = echarts.init(chartRef.value)
  const data = [
    { name: '已记录', value: (funnel.value.SUBMITTED || 0) + (funnel.value.VIEWED || 0) + (funnel.value.INTERVIEW || 0) + (funnel.value.OFFER || 0) },
    { name: '已查看', value: (funnel.value.VIEWED || 0) + (funnel.value.INTERVIEW || 0) + (funnel.value.OFFER || 0) },
    { name: '面试中', value: (funnel.value.INTERVIEW || 0) + (funnel.value.OFFER || 0) },
    { name: '已录用', value: funnel.value.OFFER || 0 }
  ]
  // 浅色带上的白字看不清，后两段换成深色字
  data.forEach((d, i) => { if (i >= 2) d.label = { color: '#1f2f26' } })
  chart.setOption({
    tooltip: { trigger: 'item' },
    // 与整站墨绿+暖橙同一套色，别让图表跳出来
    color: ['#1f5c47', '#43795f', '#79a189', '#b7c9a9'],
    series: [
      {
        type: 'funnel',
        left: '10%',
        right: '10%',
        top: 12,
        bottom: 12,
        minSize: '22%',
        sort: 'none',
        gap: 4,
        label: { position: 'inside', color: '#fffdf5', fontSize: 12, fontWeight: 500 },
        itemStyle: { borderWidth: 0, borderRadius: 6 },
        data
      }
    ]
  })
}

const changeStatus = async (row, status) => {
  await actionApi.updateApply(row.id, status, row.remark)
  row.status = status
  const f = await actionApi.funnel()
  funnel.value = f
  renderChart()
  ElMessage.success('已更新')
}

const saveRemark = async (row, value) => {
  if (value === row.remark) return
  await actionApi.updateApply(row.id, row.status, value)
  row.remark = value
}

const remove = async (row) => {
  await ElMessageBox.confirm('删除这条投递记录？', '提示', { type: 'warning' })
  await actionApi.deleteApply(row.id)
  load()
}

const openJob = (job) => {
  if (job?.id) router.push(`/jobs/${job.id}`)
}

const openSource = (job) => {
  const target = job?.careerUrl || job?.officialUrl || job?.sourceUrl
  if (target) window.open(target, '_blank', 'noopener')
}

onMounted(load)
</script>

<style scoped>
.top-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  gap: 16px;
  margin-bottom: 16px;
  align-items: stretch;
}

.chart {
  height: 232px;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.rate-line {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 14px 0 0;
  color: var(--text-sub);
  font-size: 12.5px;
}

.rate-line b {
  color: var(--brand-deep);
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
}

.rate-note {
  color: var(--text-hint);
  font-size: 11.5px;
}

.table-card {
  padding-bottom: 10px;
}

.job-cell {
  cursor: pointer;
}

.job-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 600;
}

.op-link {
  margin-right: 10px;
}

.job-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-hint);
}

.pop-label {
  margin: 0 0 3px;
  font-size: 11.5px;
  color: var(--text-hint);
}

.pop-text {
  margin: 0 0 10px;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--text-main);
}

.pop-text:last-child {
  margin-bottom: 0;
}

.nowrap {
  white-space: nowrap;
}

@media (max-width: 980px) {
  .top-grid {
    grid-template-columns: 1fr;
  }
}
</style>
