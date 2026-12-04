<template>
  <el-dialog
    v-model="visible"
    width="580px"
    :close-on-click-modal="false"
    class="apply-dialog"
  >
    <template #header>
      <div class="dlg-head">
        <h3 class="dlg-title">{{ done ? '申请已记录' : '申请职位' }}</h3>
        <p class="dlg-sub">
          {{
            done
              ? '这条申请已存进你的投递清单，但企业那边还没收到'
              : '会把你的简历摘要和这段自荐语一起记进这次申请'
          }}
        </p>
      </div>
    </template>

    <div v-if="job" class="job-brief">
      <div class="brief-main">
        <p class="brief-title">{{ job.title }}</p>
        <p class="brief-meta">
          {{ job.companyName }} · {{ job.city }}
          <template v-if="job.category"> · {{ job.category }}</template>
          <template v-if="job.daysPerWeek"> · {{ job.daysPerWeek }} 天/周</template>
        </p>
      </div>
      <span class="brief-salary" :class="{ muted: !job.salaryMin }">{{ job.salaryText }}</span>
    </div>

    <div class="site-line" :class="{ warn: !officialKnown }">
      <template v-if="officialKnown">
        <span class="site-dot ok"></span>
        已收录企业官网，提交后可直接跳过去投递
      </template>
      <template v-else>
        <span class="site-dot no"></span>
        这家企业没有公开的招聘官网，提交后只能回招聘平台看原帖
      </template>
    </div>

    <template v-if="!done">
      <div v-loading="profileLoading" class="resume-box">
        <div class="resume-head">
          <span class="resume-label">随申请提交的简历摘要</span>
          <el-link type="primary" :underline="false" @click="goProfile">去完善</el-link>
        </div>
        <p class="resume-line">{{ resumeLine }}</p>
        <div v-if="skills.length" class="chips">
          <span v-for="s in skills.slice(0, 8)" :key="s.id" class="chip">{{ s.name }}</span>
        </div>
        <p v-if="completeness < 60" class="warn">
          简历完整度 {{ completeness }}%，补全学校和技能后推荐会更准
        </p>
      </div>

      <el-form label-position="top" class="apply-form">
        <el-form-item label="联系方式">
          <el-input
            v-model="form.contact"
            placeholder="手机号或邮箱，选填"
            maxlength="60"
            clearable
          />
        </el-form-item>
        <el-form-item label="自荐语">
          <el-input
            v-model="form.coverLetter"
            type="textarea"
            :rows="5"
            maxlength="500"
            show-word-limit
            placeholder="简单说说你为什么适合这个岗位"
          />
        </el-form-item>
      </el-form>

      <p class="tip">
        这一步只是把简历摘要和自荐语存在你自己的投递记录里，<b>不会发送给企业</b>。
        想真正投递，提交后点「{{ targetLabel }}」，把材料贴到对方官网。
      </p>
    </template>

    <div v-else class="done-box">
      <div class="done-icon">✓</div>
      <p class="done-text">已记入投递清单：「{{ job?.title }}」</p>
      <p class="done-hint">
        企业<b>还没收到</b>这份材料。下一步去{{ officialKnown ? '企业官网' : '招聘平台' }}正式投递，才算真的投出去。
      </p>
    </div>

    <template #footer>
      <template v-if="!done">
        <el-button @click="visible = false">再想想</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">记录到投递清单</el-button>
      </template>
      <template v-else>
        <el-button @click="copyMaterial">复制我的自荐语</el-button>
        <el-button @click="goApplies">查看投递记录</el-button>
        <el-button v-if="applyTarget" type="primary" @click="openSource">
          {{ targetLabel }}
        </el-button>
        <el-button v-else type="primary" @click="visible = false">知道了</el-button>
      </template>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { actionApi, profileApi } from '../api'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  job: { type: Object, default: null }
})
const emit = defineEmits(['update:modelValue', 'submitted'])
const router = useRouter()

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

const profileLoading = ref(false)
const submitting = ref(false)
const done = ref(false)
const completeness = ref(0)
const skills = ref([])
const profile = ref({})
const form = reactive({ contact: '', coverLetter: '' })

const resumeLine = computed(() => {
  const p = profile.value || {}
  const edu = [p.school, p.major, p.degree].filter(Boolean).join(' · ')
  const bits = [p.realName, edu].filter(Boolean)
  if (p.expectPosition) bits.push('期望：' + p.expectPosition)
  if (!bits.length) bits.push('还没填简历，建议先去「我的简历」补一下')
  return bits.join(' | ')
})

const buildTemplate = () => {
  const p = profile.value || {}
  const who = [p.school, p.major, p.grade].filter(Boolean).join('') || '在校学生'
  const sk = skills.value.slice(0, 4).map((s) => s.name).join('、')
  const tail = sk ? `我熟悉 ${sk}，` : ''
  return `您好，我是${who}，${tail}看到贵司在招「${props.job?.title || '该岗位'}」，方向比较契合，希望能有进一步沟通的机会。`
}

const loadProfile = async () => {
  profileLoading.value = true
  try {
    const data = await profileApi.get()
    profile.value = data.profile || {}
    skills.value = data.skills || []
    completeness.value = data.completeness || 0
    if (!form.coverLetter) form.coverLetter = buildTemplate()
  } catch (e) {
    // 简历没填也不影响投递，保持空模板
  } finally {
    profileLoading.value = false
  }
}

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    done.value = false
    form.contact = ''
    form.coverLetter = ''
    profile.value = {}
    skills.value = []
    loadProfile()
  }
)

const submit = async () => {
  submitting.value = true
  try {
    await actionApi.apply(props.job.id, { ...form })
    done.value = true
    emit('submitted', props.job)
  } finally {
    submitting.value = false
  }
}

const officialKnown = computed(() => Boolean(props.job?.careerUrl || props.job?.officialUrl))
const applyTarget = computed(
  () => props.job?.careerUrl || props.job?.officialUrl || props.job?.sourceUrl || ''
)
const targetLabel = computed(() => {
  const name = props.job?.companyName || '企业'
  if (props.job?.careerUrl) return `去${name}招聘官网投递`
  if (props.job?.officialUrl) return `去${name}官网投递`
  return '去招聘平台看原帖'
})

const openSource = () => {
  if (applyTarget.value) window.open(applyTarget.value, '_blank', 'noopener')
  else ElMessage.info('这个岗位没有可跳转的页面')
}

const goApplies = () => {
  visible.value = false
  router.push('/applies')
}

const goProfile = () => {
  visible.value = false
  router.push('/profile')
}

const copyMaterial = async () => {
  const p = profile.value || {}
  const lines = [
    `应聘岗位：${props.job?.title || ''}（${props.job?.companyName || ''}）`,
    `姓名：${p.realName || '（未填）'}`,
    p.school || p.major ? `学校专业：${[p.school, p.major, p.degree].filter(Boolean).join(' · ')}` : '',
    form.contact ? `联系方式：${form.contact}` : '',
    '',
    form.coverLetter || ''
  ].filter(Boolean)
  const text = lines.join('\n')
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制，去企业页面粘贴即可')
  } catch (e) {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    ElMessage.success('已复制，去企业页面粘贴即可')
  }
}
</script>

<style scoped>
.apply-dialog {
  max-width: calc(100vw - 28px);
  border-radius: 16px;
}

.dlg-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dlg-title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
}

.dlg-sub {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-hint);
}

.job-brief {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  background: var(--surface-muted);
  border: 1px solid var(--line-soft);
  border-radius: 12px;
  padding: 12px 14px;
}

.brief-main {
  min-width: 0;
}

.brief-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 650;
}

.brief-meta {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: var(--text-sub);
}

.brief-salary {
  color: var(--brand-deep);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}

.brief-salary.muted {
  color: var(--text-hint);
  font-weight: 500;
  font-size: 13px;
}

.resume-box {
  margin-top: 14px;
  border: 1px dashed #d9dce3;
  border-radius: 12px;
  padding: 12px 14px;
  background: #fbfbfc;
}

.resume-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.resume-label {
  font-size: 12px;
  color: var(--text-hint);
}

.resume-line {
  margin: 0;
  font-size: 13px;
  color: var(--text-main);
  line-height: 1.7;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.chip {
  font-size: 11.5px;
  padding: 2px 9px;
  border-radius: 20px;
  background: var(--brand-soft);
  color: var(--brand-deep);
}

.warn {
  margin: 8px 0 0;
  font-size: 11.5px;
  color: #8a5d19;
}

.apply-form {
  margin-top: 14px;
}

.tip {
  margin: 0;
  font-size: 11.5px;
  color: var(--text-hint);
  line-height: 1.7;
}

.site-line {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 11.5px;
  color: #40684e;
}

.site-line.warn {
  color: #8a5d19;
}

.site-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: none;
}

.site-dot.ok {
  background: var(--success);
}

.site-dot.no {
  background: var(--warning);
}

.done-box {
  text-align: center;
  padding: 18px 0 6px;
}

.done-icon {
  width: 48px;
  height: 48px;
  margin: 0 auto 10px;
  border-radius: 50%;
  background: var(--mint-soft);
  color: #40684e;
  font-size: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.done-text {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.done-hint {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--text-hint);
}
</style>
