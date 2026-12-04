<template>
  <div v-loading="loading" class="page">
    <PageHeader title="数据看板" desc="岗位分布、技能热度、去重效果，都在这儿看。" kicker="Dashboard">
      <template #actions>
        <el-button plain :icon="Refresh" @click="load">刷新数据</el-button>
      </template>
    </PageHeader>

    <div class="stat-row stagger">
      <StatTile
        tone="soft"
        :icon="Briefcase"
        label="在架岗位"
        :value="stats.jobCount || 0"
        :hint="`近 7 天更新 ${stats.freshCount || 0} 条 · 合并 ${stats.mergedCount || 0} 条`"
      />
      <StatTile
        tone="soft"
        :icon="Location"
        label="覆盖城市"
        :value="stats.cityCount || 0"
        :hint="`职能方向 ${stats.categoryCount || 0} 类`"
      />
      <StatTile
        tone="soft"
        :icon="CollectionTag"
        label="技能标签"
        :value="stats.tagCount || 0"
        hint="从岗位描述自动抽取"
      />
      <StatTile
        tone="soft"
        :icon="Coin"
        label="平均日薪"
        prefix="¥"
        :value="stats.avgSalary || 0"
        :hint="`${stats.salaryKnown || 0} 条岗位公开了薪资`"
      />
    </div>

    <div v-reveal class="chart-grid">
      <div class="card">
        <h2 class="section-title">城市分布</h2>
        <div ref="cityRef" class="chart"></div>
      </div>
      <div class="card">
        <h2 class="section-title">职能分布</h2>
        <div ref="salaryRef" class="chart"></div>
      </div>
      <div class="card">
        <h2 class="section-title">
          日薪分布
          <span class="chart-sub">有 {{ stats.salaryKnown || 0 }} 条岗位公开了日薪</span>
        </h2>
        <div ref="salaryDistRef" class="chart" v-show="hasSalaryData"></div>
        <p v-if="!hasSalaryData" class="chart-empty">暂无岗位公开日薪。导入带日薪的岗位后，这里会显示区间分布。</p>
      </div>
      <div class="card">
        <h2 class="section-title">数据源分布</h2>
        <div ref="sourceRef" class="chart"></div>
      </div>
      <div class="card">
        <h2 class="section-title">技能热度 Top10</h2>
        <div ref="tagRef" class="chart"></div>
      </div>
      <div class="card">
        <h2 class="section-title">近 7 天发布趋势</h2>
        <div ref="trendRef" class="chart"></div>
      </div>
    </div>

    <div v-reveal class="ops-grid">
      <div class="card">
        <h2 class="section-title">岗位去重</h2>
        <p class="hint" style="margin: -6px 0 14px">
          同一岗位在多个平台重复发布时，用 SimHash 指纹比对合并。阈值越低，合并越激进。
        </p>
        <div class="slider-row">
          <span class="slider-label">相似度阈值</span>
          <el-slider v-model="threshold" :min="0.6" :max="0.95" :step="0.01" style="flex: 1" />
          <span class="slider-val">{{ threshold.toFixed(2) }}</span>
        </div>
        <el-button type="primary" :loading="dedupLoading" @click="runDedup">运行去重</el-button>

        <div v-if="dedupResult" class="dedup-result">
          <div class="dedup-nums">
            <span>扫描 <b>{{ dedupResult.scanned }}</b></span>
            <span>合并 <b class="danger">{{ dedupResult.merged }}</b></span>
            <span>剩余 <b class="ok">{{ dedupResult.unique }}</b></span>
          </div>
          <el-table v-if="dedupResult.pairs.length" :data="dedupResult.pairs" size="small">
            <el-table-column prop="keepTitle" label="保留" min-width="160" show-overflow-tooltip />
            <el-table-column prop="duplicateTitle" label="判定为重复" min-width="160" show-overflow-tooltip />
            <el-table-column prop="similarity" label="相似度" width="90" />
          </el-table>
          <p v-else class="hint" style="margin-top: 10px">
            这个阈值下没有发现重复岗位。把阈值调低一点再试。
          </p>
        </div>
      </div>

      <div class="card">
        <h2 class="section-title">数据维护</h2>
        <div class="op-item">
          <div>
            <p class="op-title">回源巡检岗位</p>
            <p class="hint">{{ syncText }}</p>
          </div>
          <el-button size="small" type="primary" plain :loading="sync.running" @click="runSync">
            {{ sync.running ? '巡检中…' : '立即同步' }}
          </el-button>
        </div>
        <div class="sync-result">
          <p v-for="s in sync.sources" :key="s.name" class="hint">{{ s.name }} · {{ s.state }} · 最近成功 {{ s.lastSuccess ? fmtTime(s.lastSuccess) : '尚无记录' }}</p>
        </div>
        <div class="op-item">
          <div>
            <p class="op-title">重新抽取技能标签</p>
            <p class="hint">岗位描述改过之后，标签要重算</p>
          </div>
          <el-button size="small" :loading="extractLoading" @click="runExtract">执行</el-button>
        </div>
        <div class="op-item">
          <div>
            <p class="op-title">批量导入岗位</p>
            <p class="hint">CSV 格式：岗位,公司,城市,日薪下限,日薪上限,描述,要求</p>
          </div>
          <el-upload
            :show-file-list="false"
            :auto-upload="false"
            accept=".csv,.txt"
            :on-change="handleUpload"
          >
            <el-button size="small" :loading="importLoading">选择文件</el-button>
          </el-upload>
        </div>
        <div class="op-item">
          <div>
            <p class="op-title">跑一次订阅提醒</p>
            <p class="hint">正常每天 9 点自动跑，这里可以手动触发</p>
          </div>
          <el-button size="small" :loading="subLoading" @click="runSubscribe">执行</el-button>
        </div>

        <div v-if="importResult" class="import-result">
          <p class="hint">
            导入完成：成功 {{ importResult.success }} 条，跳过 {{ importResult.skipped }} 条
          </p>
          <p v-for="e in importResult.errors" :key="e" class="hint">· {{ e }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Briefcase, Coin, CollectionTag, Location, Refresh } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import PageHeader from '../components/ui/PageHeader.vue'
import StatTile from '../components/ui/StatTile.vue'
import { adminApi } from '../api'

const loading = ref(false)
const stats = ref({})
const threshold = ref(0.78)
const dedupLoading = ref(false)
const dedupResult = ref(null)
const extractLoading = ref(false)
const importLoading = ref(false)
const importResult = ref(null)
const subLoading = ref(false)
const sync = ref({ running: false, lastRunTime: null, lastResult: {} })
let syncTimer = null

const fmtTime = (t) => (t ? String(t).replace('T', ' ').slice(0, 16) : '')

const hasSalaryData = computed(() => (stats.value.salaryBuckets || []).some((i) => i.value > 0))

const syncText = computed(() => {
  if (sync.value.running) return '正在回源核对，官网和实习僧一起查，大概 1-2 分钟'
  if (!sync.value.lastRunTime) return '还没跑过，点一下手动同步，把下架的岗位清出去'
  return `上次巡检 ${fmtTime(sync.value.lastRunTime)}，每半小时同步，03:30 全量核对`
})

const loadSyncStatus = async () => {
  try {
    sync.value = await adminApi.syncStatus()
  } catch (e) {
    // 状态拉不到不影响主看板
  }
}

const pollSync = () => {
  clearInterval(syncTimer)
  syncTimer = setInterval(async () => {
    await loadSyncStatus()
    if (!sync.value.running) {
      clearInterval(syncTimer)
      ElMessage.success('巡检完成，数据已刷新')
      load()
    }
  }, 5000)
}

const runSync = async () => {
  await adminApi.sync()
  ElMessage.success('已开始回源巡检')
  await loadSyncStatus()
  pollSync()
}

const cityRef = ref(null)
const salaryRef = ref(null)
const salaryDistRef = ref(null)
const sourceRef = ref(null)
const tagRef = ref(null)
const trendRef = ref(null)
const charts = {}
const chartPalette = ['#1f5c47', '#4d8a6b', '#79a189', '#a5bfa6', '#c9d8c1', '#8fae86', '#6f9478', '#b7c9a9']

const axisStyle = {
  axisLine: { lineStyle: { color: '#d9ded1' } },
  axisLabel: { color: '#647062', fontSize: 11 },
  splitLine: { lineStyle: { color: '#eef0e4' } }
}

const initChart = (key, el, option) => {
  if (!el) return
  if (!charts[key]) charts[key] = echarts.init(el)
  charts[key].setOption(option, true)
}

const load = async () => {
  loading.value = true
  try {
    stats.value = await adminApi.stats()
    await nextTick()
    renderCharts()
  } finally {
    loading.value = false
  }
}

const renderCharts = () => {
  const s = stats.value

  initChart('city', cityRef.value, {
    grid: { left: 45, right: 16, top: 20, bottom: 30 },
    tooltip: { trigger: 'axis', backgroundColor: '#ffffff', borderColor: '#e4e6de', textStyle: { color: '#17281e' } },
    xAxis: { type: 'category', data: (s.cityDist || []).map((i) => i.name), ...axisStyle },
    yAxis: { type: 'value', ...axisStyle },
    series: [
      {
        type: 'bar',
        data: (s.cityDist || []).map((i) => i.value),
        barWidth: 18,
        itemStyle: { color: chartPalette[0], borderRadius: [6, 6, 0, 0] }
      }
    ]
  })

  initChart('salary', salaryRef.value, {
    tooltip: { trigger: 'item', backgroundColor: '#ffffff', borderColor: '#e4e6de', textStyle: { color: '#17281e' } },
    legend: { bottom: 0, type: 'scroll', icon: 'circle', itemWidth: 8, itemHeight: 8, textStyle: { fontSize: 11, color: '#506052' } },
    color: chartPalette,
    series: [
      {
        type: 'pie',
        radius: ['44%', '68%'],
        center: ['50%', '43%'],
        itemStyle: { borderColor: '#ffffff', borderWidth: 2 },
        // 名称放图例、扇区里只留占比，十几个长分类名不会再互相压住
        label: { position: 'inside', fontSize: 11, color: '#173a2b', textBorderColor: 'rgba(255,255,255,.85)', textBorderWidth: 2, formatter: (p) => (p.percent >= 6 ? p.percent.toFixed(0) + '%' : '') },
        labelLine: { show: false },
        data: (s.categoryDist || []).filter((i) => i.value > 0)
      }
    ]
  })

  // 日薪分布：只统计公开了薪资的岗位，没有薪资的（企业官网）不混进来拉低分布
  initChart('salaryDist', salaryDistRef.value, {
    grid: { left: 45, right: 16, top: 34, bottom: 30 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: '#ffffff', borderColor: '#e4e6de', textStyle: { color: '#17281e' } },
    xAxis: { type: 'category', data: (s.salaryBuckets || []).map((i) => i.name), ...axisStyle },
    yAxis: { type: 'value', ...axisStyle },
    series: [
      {
        type: 'bar',
        data: (s.salaryBuckets || []).map((i) => i.value),
        barWidth: 22,
        itemStyle: { color: chartPalette[1], borderRadius: [6, 6, 0, 0] },
        label: { show: true, position: 'top', fontSize: 11, color: '#647062' }
      }
    ]
  })

  // 来源太碎时饼图标签会糊成一片，只留前 5 家，其余归到「其他来源」
  const rawSources = (s.sourceDist || []).filter((i) => i.value > 0).sort((a, b) => b.value - a.value)
  const restValue = rawSources.slice(5).reduce((sum, i) => sum + i.value, 0)
  const sourceData = restValue
    ? [...rawSources.slice(0, 5), { name: '其他来源', value: restValue }]
    : rawSources

  initChart('source', sourceRef.value, {
    tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 条（{d}%）', backgroundColor: '#ffffff', borderColor: '#e4e6de', textStyle: { color: '#17281e' } },
    legend: { bottom: 0, type: 'plain', icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 12, width: '94%', textStyle: { fontSize: 11, color: '#506052' } },
    color: chartPalette.slice(0, 6),
    series: [
      {
        type: 'pie',
        radius: ['42%', '66%'],
        center: ['50%', '42%'],
        itemStyle: { borderColor: '#ffffff', borderWidth: 2 },
        label: { position: 'inside', fontSize: 11, color: '#173a2b', textBorderColor: 'rgba(255,255,255,.85)', textBorderWidth: 2, formatter: (p) => (p.percent >= 6 ? p.percent.toFixed(0) + '%' : '') },
        labelLine: { show: false },
        data: sourceData
      }
    ]
  })

  const tags = (s.tagTop || []).slice().reverse()
  initChart('tag', tagRef.value, {
    grid: { left: 70, right: 24, top: 10, bottom: 20 },
    tooltip: { trigger: 'axis', backgroundColor: '#ffffff', borderColor: '#e4e6de', textStyle: { color: '#17281e' } },
    xAxis: { type: 'value', ...axisStyle },
    yAxis: { type: 'category', data: tags.map((i) => i.name), ...axisStyle },
    series: [
      {
        type: 'bar',
        data: tags.map((i) => i.value),
        barWidth: 12,
        itemStyle: { color: chartPalette[1], borderRadius: [0, 6, 6, 0] },
        label: { show: true, position: 'right', fontSize: 11, color: '#647062' }
      }
    ]
  })

  initChart('trend', trendRef.value, {
    grid: { left: 40, right: 20, top: 20, bottom: 30 },
    tooltip: { trigger: 'axis', backgroundColor: '#ffffff', borderColor: '#e4e6de', textStyle: { color: '#17281e' } },
    xAxis: { type: 'category', boundaryGap: false, data: (s.trend || []).map((i) => i.name), ...axisStyle },
    yAxis: { type: 'value', ...axisStyle },
    series: [
      {
        type: 'line',
        smooth: true,
        data: (s.trend || []).map((i) => i.value),
        symbolSize: 6,
        itemStyle: { color: chartPalette[0] },
        lineStyle: { width: 2 },
        areaStyle: { color: 'rgba(31,92,71,0.10)' }
      }
    ]
  })
}

const runDedup = async () => {
  dedupLoading.value = true
  try {
    dedupResult.value = await adminApi.dedup(threshold.value)
    ElMessage.success(`去重完成，合并了 ${dedupResult.value.merged} 条`)
    await load()
  } finally {
    dedupLoading.value = false
  }
}

const runExtract = async () => {
  extractLoading.value = true
  try {
    const count = await adminApi.reextract()
    ElMessage.success(`已重新抽取 ${count} 条岗位的标签`)
  } finally {
    extractLoading.value = false
  }
}

const handleUpload = async (file) => {
  importLoading.value = true
  try {
    const formData = new FormData()
    formData.append('file', file.raw)
    importResult.value = await adminApi.importCsv(formData)
    ElMessage.success('导入完成')
    await load()
  } finally {
    importLoading.value = false
  }
}

const runSubscribe = async () => {
  subLoading.value = true
  try {
    const count = await adminApi.runSubscribe()
    ElMessage.success(`已生成 ${count} 条订阅通知`)
  } finally {
    subLoading.value = false
  }
}

onMounted(async () => {
  await load()
  await loadSyncStatus()
  // 上一次巡检还没跑完时（比如刷新了页面），接着轮询
  if (sync.value.running) pollSync()
})

onUnmounted(() => clearInterval(syncTimer))
</script>

<style scoped>
.stat-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.chart {
  height: 230px;
}

.chart-sub {
  margin-left: 8px;
  font-size: 11.5px;
  font-weight: 400;
  color: var(--text-hint);
}

.chart-empty {
  display: grid;
  place-items: center;
  height: 230px;
  margin: 0;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  color: var(--text-hint);
  font-size: 12.5px;
}

.ops-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}

.slider-label {
  font-size: 12.5px;
  color: var(--text-sub);
  flex: none;
}

.slider-val {
  font-size: 13px;
  font-weight: 600;
  color: var(--brand-deep);
  width: 36px;
  text-align: right;
}

.dedup-result {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
}

.dedup-nums {
  display: flex;
  gap: 18px;
  font-size: 12.5px;
  color: var(--text-sub);
  margin-bottom: 10px;
}

.dedup-nums b {
  font-size: 15px;
  color: var(--text-main);
  margin-left: 2px;
}

.dedup-nums .danger {
  color: var(--danger);
}

.dedup-nums .ok {
  color: var(--success);
}

.op-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--line-soft);
}

.op-item:last-child {
  border-bottom: none;
}

.op-title {
  margin: 0 0 2px;
  font-size: 13px;
  font-weight: 500;
}

.import-result {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--line);
}

.sync-result {
  margin: 4px 0 10px;
  padding: 10px 12px;
  background: #f4f6ec;
  border: 1px solid var(--line);
  border-radius: 10px;
}

.sync-result .hint {
  margin: 0 0 3px;
}

.sync-result .hint:last-child {
  margin-bottom: 0;
}

@media (max-width: 1100px) {
  .stat-row {
    grid-template-columns: repeat(2, 1fr);
  }

  .chart-grid,
  .ops-grid {
    grid-template-columns: 1fr;
  }
}
</style>
