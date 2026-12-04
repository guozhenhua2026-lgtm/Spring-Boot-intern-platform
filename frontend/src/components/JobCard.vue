<template>
  <article class="job-card" @click="$emit('open', job)">
    <div class="card-body">
      <slot name="lead" />
      <div class="card-info">
        <p class="company-row">
          <span v-if="job.companyName" class="company"><el-icon><OfficeBuilding /></el-icon>{{ job.companyName }}</span>
          <span v-if="job.category" class="category">{{ job.category }}</span>
        </p>
        <h3 class="job-title">
          <button type="button" @click.stop="$emit('open', job)">{{ job.title }}</button>
        </h3>
        <div class="meta-row">
          <span v-if="job.city"><el-icon><Location /></el-icon>{{ job.city }}{{ job.district ? ' ' + job.district : '' }}</span>
          <span v-if="job.eduRequire"><el-icon><School /></el-icon>{{ job.eduRequire }}</span>
          <span v-if="job.daysPerWeek"><el-icon><Calendar /></el-icon>{{ job.daysPerWeek }} 天/周</span>
          <span class="salary" :class="{ muted: !job.salaryMin }">{{ job.salaryText }}</span>
        </div>
        <div v-if="job.tags?.length || job.mergedCount > 1" class="tags">
          <span v-for="t in (job.tags || []).slice(0, 5)" :key="t" class="job-tag">{{ t }}</span>
          <span v-if="job.mergedCount > 1" class="merged">多源合并 {{ job.mergedCount }}</span>
        </div>
      </div>
      <div class="card-foot">
        <div class="publication">
          <span v-if="job.publishTime">{{ formatTime(job.publishTime) }}</span>
          <span v-if="isStale" class="stale-tag">较久未更新</span>
          <span v-if="job.viewCount">{{ job.viewCount }} 人看过</span>
        </div>
        <div class="actions">
          <span v-if="job.score != null" class="score-chip">{{ job.score }} 匹配</span>
          <button class="fav" type="button" :class="{ active: job.favorited }" :aria-pressed="!!job.favorited"
            :aria-label="job.favorited ? '取消收藏' : '收藏岗位'" @click.stop="$emit('favorite', job)">
            <el-icon><StarFilled v-if="job.favorited" /><Star v-else /></el-icon>
          </button>
          <el-tag v-if="job.status === 0" type="info" effect="plain">已下线</el-tag>
          <el-tag v-else-if="job.applied" type="success" effect="plain">已记录</el-tag>
          <el-button v-else class="apply-btn" size="small" type="primary" @click.stop="$emit('apply', job)">投递</el-button>
        </div>
      </div>
    </div>
    <slot name="footer" />
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { Calendar, Location, OfficeBuilding, School, Star, StarFilled } from '@element-plus/icons-vue'

const props = defineProps({ job: { type: Object, required: true } })
defineEmits(['open', 'favorite', 'apply'])

// 超过 60 天没更新的岗位，标一下，避免学生把时间浪费在可能已招满的岗位上
const isStale = computed(() => {
  const t = props.job?.publishTime
  if (!t) return false
  const d = new Date(t.replace('T', ' ').replace(/-/g, '/'))
  return Date.now() - d.getTime() > 60 * 86400000
})

const formatTime = (t) => {
  if (!t) return ''
  const date = new Date(t.replace('T', ' ').replace(/-/g, '/'))
  const diff = Date.now() - date.getTime()
  const days = Math.floor(diff / 86400000)
  if (days <= 0) return '今天发布'
  if (days === 1) return '昨天发布'
  if (days < 30) return `${days} 天前发布`
  return t.slice(0, 10)
}
</script>

<style scoped>
.job-card {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 18px clamp(16px, 2vw, 26px);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--card-bg);
  cursor: pointer;
  transition: background-color .18s, border-color .18s;
}
.job-card:hover, .job-card:focus-within {
  border-color: var(--line-strong);
  background-color: #fcfcfa;
}
.card-body { flex: 1; display: flex; align-items: stretch; justify-content: space-between; gap: 18px; min-height: 100%; }
.card-info { flex: 1; min-width: 0; align-self: center; }
.company-row, .meta-row, .tags, .actions, .publication { display: flex; align-items: center; flex-wrap: wrap; }
.company-row { gap: 6px 10px; margin: 0 0 6px; font-size: 12px; }
.company, .meta-row span { display: inline-flex; align-items: center; gap: 5px; }
.company { font-weight: 600; color: var(--text-sub); }
.category { padding-inline-start: 9px; border-inline-start: 1px solid var(--line); color: var(--text-sub); }
.job-title { margin: 0; font: 650 19px/1.45 var(--font-display); letter-spacing: -.025em; }
.job-title button {
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(--text-main);
  cursor: pointer;
  text-align: start;
  overflow-wrap: anywhere;
}
.job-title button:hover { color: var(--brand); }
.meta-row { gap: 5px 13px; margin-top: 7px; color: var(--text-sub); font-size: 12px; }
.meta-row .el-icon, .company .el-icon { color: #617565; }
.salary { color: #975322; font-weight: 650; }
.salary.muted { font-weight: 400; color: var(--text-sub); }
.tags { gap: 5px; margin-top: 10px; }
.job-tag, .merged {
  padding: 3px 8px;
  border-radius: 5px;
  color: #47604e;
  background: #eef3e9;
  font-size: 11px;
}
.merged { color: #874c21; background: #fcf0dd; }
.card-foot { display: flex; flex-direction: column; justify-content: space-between; align-items: flex-end; gap: 8px; max-width: 220px; }
.publication { gap: 3px 9px; justify-content: flex-end; color: var(--text-hint); font-size: 11px; }
.stale-tag { color: #8b562c; }
.actions { gap: 7px; justify-content: flex-end; }
.score-chip { color: var(--brand-deep); font-weight: 600; font-size: 12px; }
.fav {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--line);
  border-radius: 9px;
  color: var(--text-sub);
  background: transparent;
  cursor: pointer;
  font-size: 18px;
}
.fav:hover, .fav.active { background: #f9eddc; color: #90501c; border-color: #ddc4a4; }
.apply-btn {
  height: 36px;
  padding: 0 17px;
  border-radius: 9px;
  font-size: 13px;
}
@container (max-width: 660px) {
  .card-body { flex-direction: column; gap: 10px; }
  .card-info { width: 100%; }
  .job-title { font-size: 17px; }
  .card-foot { max-width: none; flex-direction: row; align-items: center; flex-wrap: wrap; padding-top: 9px; border-top: 1px solid var(--line); }
  .actions { margin-inline-start: auto; }
  .publication { justify-content: flex-start; }
}
@media (pointer: coarse) {
  .fav, .apply-btn { min-width: 44px; min-height: 44px; }
}
</style>
