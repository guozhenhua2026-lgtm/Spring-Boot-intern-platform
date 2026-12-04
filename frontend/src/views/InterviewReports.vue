<template>
  <div class="page">
    <PageHeader
      title="面试报告"
      desc="每次模拟面试的题目、你的回答和复盘结论，都存在当前浏览器里。"
      kicker="Reports"
    >
      <template #meta>
        <p class="meta-line">共 <b>{{ entries.length }}</b> 份报告</p>
      </template>
      <template #actions>
        <el-button plain :icon="Search" @click="$router.push('/jobs')">去找岗位练一练</el-button>
      </template>
    </PageHeader>

    <div v-if="!entries.length" class="empty-zone">
    <EmptyState
      :icon="Document"
      title="还没有面试报告"
      description="去任意岗位详情页点「模拟面试」，聊完一轮就会自动存一份报告在这里，方便你对比几次的进步。"
    >
      <template #action>
        <el-button type="primary" plain :icon="Search" @click="$router.push('/jobs')">去看岗位</el-button>
      </template>
    </EmptyState>
    </div>

    <div v-else class="report-list stagger">
      <article v-for="entry in entries" :key="entry.id" class="report-card">
        <div class="report-main">
          <p class="report-kicker">
            <span class="kicker-company">{{ entry.company || '未记录公司' }}</span>
            <span class="kicker-divider" aria-hidden="true"></span>
            <span>{{ entry.generated }}</span>
          </p>
          <h2 class="report-title">{{ entry.jobTitle || '岗位 ' + entry.jobId }}</h2>
          <p class="report-meta">
            <span>{{ (entry.rounds || []).length }} 题</span>
            <span class="dot" aria-hidden="true"></span>
            <span>场次 {{ entry.id }}</span>
            <template v-if="entry.parent">
              <span class="dot" aria-hidden="true"></span>
              <span>复练自 {{ entry.parent }}</span>
            </template>
          </p>
        </div>
        <router-link
          class="report-link"
          :to="{ path: '/jobs/' + entry.jobId, query: { report: entry.id } }"
        >
          查看报告
          <el-icon><ArrowRight /></el-icon>
        </router-link>
      </article>
    </div>
  </div>
</template>

<script setup>
import { ArrowRight, Document, Search } from '@element-plus/icons-vue'
import EmptyState from '../components/ui/EmptyState.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import { userStore } from '../store/user'

const owner = userStore.user?.id ?? userStore.user?.userId ?? userStore.user?.username
const prefix = 'interview:' + owner + ':'
const entries = []
for (const key of Object.keys(localStorage)) {
  if (!key.startsWith(prefix) || !key.endsWith(':reports')) continue
  const jobId = key.slice(prefix.length, -':reports'.length)
  try {
    for (const entry of JSON.parse(localStorage.getItem(key))) entries.push({ jobId, ...entry })
  } catch {
    /* 单条坏掉不影响其它报告读取 */
  }
}
entries.sort((a, b) => Date.parse(b.generated) - Date.parse(a.generated))
</script>

<style scoped>
.meta-line {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  margin: 10px 0 0;
  color: var(--text-hint);
  font-size: 12.5px;
}
.meta-line b {
  color: var(--brand-deep);
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 600;
}

.empty-zone {
  display: grid;
  place-content: center;
  min-height: min(54vh, 460px);
}

.report-list {
  display: grid;
  gap: 12px;
}

.report-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 20px 22px;
  border-radius: var(--radius-md);
  background: var(--card-bg);
  border: 1px solid var(--line);
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

@media (hover: hover) {
  .report-card:hover {
    transform: translateY(-2px);
    border-color: rgba(160, 182, 152, 0.85);
    box-shadow: var(--edge-light), var(--shadow-2);
  }
}

.report-main {
  min-width: 0;
}

.report-kicker {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 8px;
  color: var(--text-hint);
  font-size: 11.5px;
  letter-spacing: 0.02em;
}

.kicker-company {
  color: var(--mint);
  font-weight: 600;
}

.kicker-divider {
  width: 1px;
  height: 10px;
  background: rgba(180, 192, 168, 0.7);
}

.report-title {
  margin: 0;
  color: var(--text-main);
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}

.report-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 8px 0 0;
  color: var(--text-sub);
  font-size: 12px;
}

.dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #b6c0aa;
}

.report-link {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 7px;
  padding: 9px 15px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface-muted);
  color: var(--brand-deep);
  font-size: 12.5px;
  font-weight: 600;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.report-link:hover {
  transform: translateX(2px);
  box-shadow: 0 8px 18px -12px rgba(22, 62, 48, 0.6);
}

@media (max-width: 620px) {
  .report-card {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    padding: 18px 16px;
  }
}
</style>
