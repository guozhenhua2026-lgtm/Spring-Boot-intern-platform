<template>
  <div v-loading="loading" class="page">
    <div v-if="job" class="detail">
      <div v-reveal class="main-col">
        <el-alert
          v-if="job.status === 0"
          class="offline-alert"
          type="warning"
          :closable="false"
          show-icon
          :title="job.offlineReason || '这个岗位已合并到内容相同的岗位上'"
          :description="
            job.offlineReason
              ? '下面保留的是抓取时的快照，投递入口已关闭，建议看看其他在招的岗位。'
              : '同岗位在其他来源发布过，已合并展示，这里保留的是历史快照。'
          "
        />
        <div class="card head-card">
          <div class="head-top">
            <div class="head-copy">
              <router-link class="back-link" to="/jobs">← 岗位广场</router-link>
              <h1 class="job-title">
                {{ job.title }}
                <el-tag v-if="job.mergedCount > 1" size="small" type="warning" effect="plain" round>
                  多源合并 {{ job.mergedCount }} 条
                </el-tag>
              </h1>
              <div class="meta-row">
                <span class="company">{{ job.companyName }}</span>
                <span class="divider">·</span>
                <span>{{ job.city }}{{ job.district ? ' ' + job.district : '' }}</span>
              </div>
            </div>
            <div class="salary-wrap">
              <div class="salary" :class="{ muted: !job.salaryMin }">{{ job.salaryText }}</div>
              <span v-if="!job.salaryMin" class="salary-note">该企业未公示薪资</span>
            </div>
          </div>

          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">职能方向</span>
              <span class="info-value">{{ job.category || '未标注' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">学历要求</span>
              <span class="info-value">{{ job.eduRequire || '未标注' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">每周出勤</span>
              <span class="info-value">{{ job.daysPerWeek ? job.daysPerWeek + ' 天/周' : '未标注' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">实习时长</span>
              <span class="info-value">{{ job.durationMonths ? job.durationMonths + ' 个月' : '未标注' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">公司规模</span>
              <span class="info-value">{{ job.companySize || '未标注' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">所属行业</span>
              <span class="info-value">{{ job.industry || '未标注' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据来源</span>
              <span class="info-value">
                {{ job.sourceName || '平台整理' }}
                <el-link
                  v-if="companyLink"
                  type="primary"
                  :underline="false"
                  class="site-link"
                  @click="openCompany"
                >
                  · {{ companyLinkLabel }} ↗
                </el-link>
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">发布时间</span>
              <span class="info-value">{{ (job.publishTime || '').slice(0, 10) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">重复发布</span>
              <span class="info-value">{{ job.mergedCount > 1 ? job.mergedCount + ' 条' : '无' }}</span>
            </div>
          </div>

          <div v-if="job.tagWeights?.length" class="tag-block">
            <span v-for="t in job.tagWeights || []" :key="t.tagId" class="tag-pill" :class="{ strong: t.weight >= 3 }">
              {{ t.name }}
            </span>
          </div>
        </div>

        <InterviewPrep :key="job.id" :job-id="job.id" :job-title="job.title" :company="job.companyName" :description="[job.description, job.requirement].filter(Boolean).join('\n')" :tags="job.tagWeights?.map(tag => tag.name) || []" />

        <div class="card">
          <h2 class="section-title">岗位描述</h2>
          <p class="text-block">{{ job.description || '暂无描述' }}</p>
          <h2 class="section-title" style="margin-top: 22px">任职要求</h2>
          <p class="text-block">{{ job.requirement || '暂无要求' }}</p>
        </div>
      </div>

      <aside class="side-col">
        <div class="card score-card">
          <h2 class="section-title">匹配度分析</h2>
          <div class="score-head">
            <div class="ring" :style="ringStyle">
              <span class="ring-num">{{ job.score }}</span>
              <span class="ring-unit">分</span>
            </div>
            <div class="score-desc">
              <p class="score-level">{{ scoreLevel }}</p>
              <p class="hint">基于你的简历算出来的</p>
            </div>
          </div>

          <div class="dims">
            <div v-for="(val, key) in job.parts" :key="key" class="dim">
              <div class="dim-top">
                <span>{{ key }}</span>
                <span class="dim-val">{{ val }} / {{ job.fullMarks[key] }}</span>
              </div>
              <div class="dim-bar">
                <div class="dim-fill" :style="{ width: barWidth(val, job.fullMarks[key]) }"></div>
              </div>
            </div>
          </div>

          <div v-if="job.reasons && job.reasons.length" class="reasons">
            <p class="reason-title">为什么推荐给你</p>
            <p v-for="r in job.reasons" :key="r" class="reason-item">· {{ r }}</p>
          </div>

          <button type="button" class="ask-ai" @click="askAi">
            <el-icon><MagicStick /></el-icon>
            <span>问问 AI：这个岗位适合我吗</span>
            <span class="ask-arrow" aria-hidden="true">→</span>
          </button>

          <div class="actions">
            <el-button
              type="primary"
              size="large"
              :disabled="job.applied || job.status === 0"
              @click="applyOpen = true"
            >
              {{ job.status === 0 ? (job.offlineReason ? '岗位已下线' : '已合并展示') : job.applied ? '已记录' : '记录这次申请' }}
            </el-button>
            <el-button size="large" @click="toggleFavorite">
              {{ job.favorited ? '取消收藏' : '收藏' }}
            </el-button>
            <el-button v-if="companyLink" size="large" @click="openCompany">
              {{ officialPosting ? '查看官网职位原文' : '去企业官网' }}
            </el-button>
          </div>
          <p class="hint" style="margin-top: 10px">
            投递会带上你的简历摘要和自荐语，记在「投递记录」里
          </p>
        </div>
      </aside>
    </div>

    <div v-else-if="!loading" class="missing card">
      <p class="missing-title">岗位不存在或已下线</p>
      <p class="missing-desc">这个链接对应的岗位可能已撤下，去岗位广场看看还在招的机会。</p>
      <router-link class="back-link" to="/jobs">返回岗位广场</router-link>
    </div>

    <ApplyDialog v-model="applyOpen" :job="job" @submitted="onApplied" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { MagicStick } from '@element-plus/icons-vue'
import ApplyDialog from '../components/ApplyDialog.vue'
import InterviewPrep from '../components/InterviewPrep.vue'
import { actionApi, jobApi } from '../api'

const route = useRoute()

const loading = ref(false)
const job = ref(null)
const applyOpen = ref(false)

const scoreLevel = computed(() => {
  const s = job.value?.score ?? 0
  if (s >= 85) return '非常匹配，建议投'
  if (s >= 70) return '比较匹配，可以试试'
  if (s >= 55) return '一般匹配，看你看重什么'
  return '匹配度偏低，慎重考虑'
})

const ringStyle = computed(() => {
  const s = Math.min(100, job.value?.score ?? 0)
  const color = s >= 85 ? 'var(--success)' : s >= 70 ? 'var(--brand)' : s >= 55 ? 'var(--warning)' : '#b8b9ad'
  return {
    background: `conic-gradient(${color} ${s * 3.6}deg, #e3e6ec 0deg)`
  }
})

const barWidth = (val, full) => `${Math.min(100, (val / (full || 1)) * 100)}%`

const officialPosting = computed(() => {
  const url = job.value?.sourceUrl || ''
  const publicPostingPatterns = [
    /^https:\/\/app\.mokahr\.com\/social-recruitment\/shanbay\/187942#\/job\/[0-9a-f-]{36}$/,
    /^https:\/\/job-boards\.eu\.greenhouse\.io\/imc\/jobs\/\d+$/,
    /^https:\/\/job-boards\.greenhouse\.io\/(?:flowtraders|worldquant|quberesearchandtechnologies)\/jobs\/\d+$/,
    /^https:\/\/www\.jumptrading\.com\/hr\/job\?gh_jid=\d+$/,
    /^https:\/\/www\.tower-research\.com\/open-positions\/\?gh_jid=\d+$/,
  ]
  if (publicPostingPatterns.some(pattern => pattern.test(url))) return url
  if (url.startsWith('https://zhaopin.kuaishou.cn/#/official/trainee/job-info/')) return url
  if (/^https:\/\/(jobs\.bilibili\.com\/campus\/positions\/\d+|jobs\.bytedance\.com\/campus\/position\/\d+\/detail)$/.test(url)) return url
  if (url.startsWith('https://jobs.continental.com/en/detail-page/job-detail/') || url.startsWith('https://www.sika.com/en/career/jobs/job-posting-page/')) return url
  return /^(?:https:\/\/hr\.163\.com\/position\/detail\?id=\d+$|https:\/\/www\.amazon\.jobs\/en\/jobs\/\d+\/)/.test(url) ? url : ''
})
const companyLink = computed(() => officialPosting.value || job.value?.careerUrl || job.value?.officialUrl || '')
const companyLinkLabel = computed(() =>
  officialPosting.value ? '官网职位原文' : job.value?.careerUrl ? '企业招聘官网' : '企业官网'
)
const openCompany = () => {
  if (companyLink.value) window.open(companyLink.value, '_blank', 'noopener')
}

const load = async () => {
  loading.value = true
  try {
    job.value = await jobApi.detail(route.params.id)
  } catch {
    job.value = null
  } finally {
    loading.value = false
  }
}

const askAi = () => {
  window.dispatchEvent(new CustomEvent('open-ai-chat', {
    detail: { prompt: '这个岗位适合我吗？我该重点准备什么？', autoSend: true }
  }))
}

const onApplied = () => {
  if (job.value) job.value.applied = true
}

const toggleFavorite = async () => {
  if (job.value.favorited) {
    await actionApi.unfavorite(job.value.id)
    job.value.favorited = false
    ElMessage.success('已取消收藏')
  } else {
    await actionApi.favorite(job.value.id)
    job.value.favorited = true
    ElMessage.success('已收藏')
  }
}

onMounted(load)
</script>

<style scoped>
.detail {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 16px;
  align-items: start;
}

.offline-alert {
  margin-bottom: 4px;
  border-radius: 12px;
}

.main-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.head-top {
  margin: 0;
  padding: clamp(20px, 3vw, 34px);
  color: #f3f6f1;
  background: #14352a;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}
.head-card { padding: 0; overflow: hidden; }
.head-copy { min-width: 0; }
.back-link { display: inline-block; padding: 4px 0; margin-bottom: 15px; color: #e2e9d7; font-size: 12px; }
.back-link:hover { text-decoration: underline; text-underline-offset: 4px; }
.missing { display: grid; justify-items: start; gap: 8px; padding: 44px 34px; }
.missing-title { margin: 0; font-family: var(--font-display); font-size: 22px; font-weight: 600; letter-spacing: -0.02em; color: var(--text-main); }
.missing-desc { margin: 0 0 6px; color: var(--text-sub); font-size: 13px; }
.missing .back-link { display: inline-flex; align-items: center; gap: 6px; margin: 0; padding: 8px 14px; border-radius: var(--radius-md); background: var(--brand); color: #fff; font-size: 13px; text-decoration: none; }
.head-top .meta-row, .head-top .company, .head-top .divider { color: #dae4d4; }
.head-top .salary { color: #ffd099; }
.head-top .salary-note { color: #d4dfd1; }

.job-title {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: clamp(25px, 2.4vw, 38px);
  line-height: 1.28;
  overflow-wrap: anywhere;
  font-weight: 650;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13px;
  color: var(--text-sub);
}

.company {
  color: var(--forest-light);
  font-weight: 650;
}

.divider {
  color: #536174;
}

.salary-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex: none;
}

.salary {
  font-size: 18px;
  font-weight: 600;
  color: var(--brand-deep);
  white-space: nowrap;
}

.salary.muted {
  color: var(--text-hint);
  font-weight: 500;
}

.salary-note {
  font-size: 11.5px;
  color: var(--text-hint);
  white-space: nowrap;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
  padding: 22px clamp(18px, 2.3vw, 30px);
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: var(--text-hint);
}

.info-value {
  font-size: 13px;
  font-weight: 500;
}

.site-link {
  font-size: 12.5px;
  font-weight: 400;
  vertical-align: baseline;
}

.tag-block {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0 clamp(18px, 2.3vw, 30px) 20px;
}

.tag-pill {
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 6px;
  background: var(--surface-muted);
  color: var(--text-sub);
}

.tag-pill.strong {
  background: var(--brand-soft);
  color: var(--brand-deep);
}

.text-block {
  margin: 0;
  font-size: 13.5px;
  line-height: 2;
  color: var(--text-main);
  white-space: pre-wrap;
}

.side-col {
  position: sticky;
  top: 16px;
}

.score-head {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 18px;
}

.ring {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  display: flex;
  align-items: baseline;
  justify-content: center;
  position: relative;
  flex: none;
}

.ring::after {
  content: '';
  position: absolute;
  inset: 8px;
  border-radius: 50%;
  background: var(--card-bg);
}

.ring-num {
  position: relative;
  z-index: 1;
  font-size: 24px;
  font-weight: 600;
  margin-top: 28px;
}

.ring-unit {
  position: relative;
  z-index: 1;
  font-size: 11px;
  color: var(--text-hint);
  margin-left: 1px;
}

.score-desc p {
  margin: 0;
}

.score-level {
  font-size: 13.5px;
  font-weight: 500;
  margin-bottom: 4px !important;
}

.dims {
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 14px 0;
  border-top: 1px dashed var(--line);
}

.dim-top {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-sub);
  margin-bottom: 5px;
}

.dim-val {
  color: var(--text-hint);
}

.dim-bar {
  height: 6px;
  border-radius: 3px;
  background: #e7e9ef;
  overflow: hidden;
}

.dim-fill {
  height: 100%;
  border-radius: 3px;
  background: var(--brand);
}

.reasons {
  padding: 12px 0;
  border-top: 1px dashed var(--line);
}

.reason-title {
  font-size: 12px;
  color: var(--text-hint);
  margin: 0 0 6px;
}

.reason-item {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.9;
  color: var(--text-main);
}

.ask-ai {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  margin: 10px 0 16px;
  padding: 10px 12px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  font-family: var(--font-text);
  font-size: 12.5px;
  color: var(--brand-deep);
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.ask-ai:hover {
  border-color: var(--brand);
  background: #eef2e7;
  transform: translateY(-1px);
}

.ask-ai .el-icon {
  font-size: 15px;
}

.ask-arrow {
  margin-left: auto;
  color: var(--mint);
}

.actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.actions .el-button {
  margin: 0;
  min-width: 0;
  font-size: 13px;
  padding-inline: 8px;
}
.actions .el-button:first-child { grid-column: 1 / -1; }
@media (max-width: 640px) {
  .head-top { flex-direction: column; }
  .salary-wrap { flex-direction: row; align-items: baseline; gap: 8px; }
  .info-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 1000px) {
  .detail {
    grid-template-columns: 1fr;
  }
}
</style>
