<template>
  <div v-loading="loading" class="page">
    <PageHeader
      title="我的简历"
      desc="填得越细，推荐越准。技能标签会直接参与匹配打分。"
      kicker="Resume"
    >
      <template #actions>
        <el-button plain :icon="MagicStick" @click="openParse">识别简历</el-button>
        <el-button type="primary" :loading="saving" @click="saveAll">保存简历</el-button>
      </template>
    </PageHeader>

    <div class="layout">
      <div class="main-col">
        <div class="card">
          <h2 class="section-title">基本信息</h2>
          <el-form label-position="top" class="grid-form">
            <el-form-item label="姓名">
              <el-input v-model="profile.realName" placeholder="真实姓名" />
            </el-form-item>
            <el-form-item label="学校">
              <el-input v-model="profile.school" placeholder="学校名称" />
            </el-form-item>
            <el-form-item label="专业">
              <el-input v-model="profile.major" placeholder="如 计算机科学与技术" />
            </el-form-item>
            <el-form-item label="学历">
              <el-select v-model="profile.degree" placeholder="选择学历">
                <el-option label="大专" value="大专" />
                <el-option label="本科" value="本科" />
                <el-option label="硕士" value="硕士" />
                <el-option label="博士" value="博士" />
              </el-select>
            </el-form-item>
            <el-form-item label="年级">
              <el-select v-model="profile.grade" placeholder="选择年级">
                <el-option label="大一" value="大一" />
                <el-option label="大二" value="大二" />
                <el-option label="大三" value="大三" />
                <el-option label="大四" value="大四" />
                <el-option label="研一" value="研一" />
                <el-option label="研二" value="研二" />
              </el-select>
            </el-form-item>
            <el-form-item label="每周可实习天数">
              <el-input-number v-model="profile.expectDays" :min="1" :max="7" style="width: 100%" />
            </el-form-item>
          </el-form>
        </div>

        <div class="card">
          <h2 class="section-title">求职意向</h2>
          <el-form label-position="top" class="grid-form">
            <el-form-item label="期望城市">
              <el-select v-model="profile.expectCity" placeholder="选择城市" filterable allow-create>
                <el-option v-for="c in cities" :key="c" :label="c" :value="c" />
              </el-select>
            </el-form-item>
            <el-form-item label="期望岗位方向">
              <el-input v-model="profile.expectPosition" placeholder="如 Java 后端开发" />
            </el-form-item>
            <el-form-item label="期望日薪（元）">
              <div class="salary-range">
                <el-input-number v-model="profile.expectSalaryMin" :min="0" :step="50" controls-position="right" />
                <span class="dash">—</span>
                <el-input-number v-model="profile.expectSalaryMax" :min="0" :step="50" controls-position="right" />
              </div>
            </el-form-item>
          </el-form>
        </div>

        <div class="card">
          <h2 class="section-title">技能标签</h2>
          <p class="hint" style="margin: -6px 0 12px">
            从标签库里选，避免「Java / java / JAVA」变成三个东西，这是匹配算法能算准的前提。
          </p>
          <el-select
            v-model="skillIds"
            multiple
            filterable
            placeholder="搜索并选择技能"
            style="width: 100%"
          >
            <el-option v-for="t in allTags" :key="t.id" :label="t.name" :value="t.id" />
          </el-select>
          <div class="skill-preview">
            <span v-for="t in selectedSkillTags" :key="t.id" class="chip-tag">{{ t.name }}</span>
            <span v-if="selectedSkillTags.length === 0" class="hint">还没选技能</span>
          </div>
        </div>

        <div class="card">
          <div class="card-head-row">
            <h2 class="section-title" style="margin: 0">教育经历</h2>
            <el-button size="small" plain :icon="Plus" @click="openEdu()">添加</el-button>
          </div>
          <div v-if="edus.length === 0" class="hint" style="padding: 12px 0">还没有填写教育经历</div>
          <div v-for="e in edus" :key="e.id" class="exp-item">
            <div class="exp-main">
              <p class="exp-title">{{ e.school }} · {{ e.major }}</p>
              <p class="exp-sub">{{ e.degree }} · {{ e.startDate }} - {{ e.endDate }}</p>
              <p v-if="e.description" class="exp-desc">{{ e.description }}</p>
            </div>
            <div class="exp-ops">
              <el-link type="primary" :underline="false" @click="openEdu(e)">编辑</el-link>
              <el-link type="danger" :underline="false" @click="removeEdu(e.id)">删除</el-link>
            </div>
          </div>
        </div>

        <div v-for="group in experienceGroups" :key="group.type" class="card">
          <div class="card-head-row">
            <h2 class="section-title" style="margin: 0">{{ group.label }}</h2>
            <el-button size="small" plain :icon="Plus" @click="openExp(null, group.type)">添加</el-button>
          </div>
          <div v-if="!group.rows.length" class="hint" style="padding: 12px 0">还没有填写{{ group.label }}</div>
          <div v-for="e in group.rows" :key="e.id" class="exp-item">
            <div class="exp-main">
              <p class="exp-title">{{ e.company }} · {{ e.position }}</p>
              <p class="exp-sub">{{ e.startDate }} - {{ e.endDate }}</p>
              <p v-if="e.description" class="exp-desc">{{ e.description }}</p>
            </div>
            <div class="exp-ops">
              <el-link type="primary" :underline="false" @click="openExp(e)">编辑</el-link>
              <el-link type="danger" :underline="false" @click="removeExp(e.id)">删除</el-link>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="section-title">自我评价</h2>
          <el-input
            v-model="profile.selfIntro"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            placeholder="结合具体表现，写下你的优势和需要提升的地方"
          />
        </div>
      </div>

      <aside class="side-col">
        <div class="card">
          <h2 class="section-title">简历完整度</h2>
          <el-progress
            type="dashboard"
            :percentage="completeness"
            :width="130"
            :color="progressColor"
          />
          <p class="hint" style="text-align: center; margin-top: 8px">
            {{ completenessTip }}
          </p>
        </div>

        <div class="card tip-card">
          <h2 class="section-title">小提示</h2>
          <p class="tip-line">· 技能标签选得准，匹配分会明显变高</p>
          <p class="tip-line">· 期望城市填了，外地岗位会自动降权</p>
          <p class="tip-line">· 改完简历去「为我推荐」看看排名变化</p>
        </div>
      </aside>
    </div>

    <el-dialog v-model="eduDialog" :title="eduForm.id ? '编辑教育经历' : '添加教育经历'" width="480px">
      <el-form label-position="top">
        <el-form-item label="学校">
          <el-input v-model="eduForm.school" />
        </el-form-item>
        <el-form-item label="专业">
          <el-input v-model="eduForm.major" />
        </el-form-item>
        <el-form-item label="学历">
          <el-input v-model="eduForm.degree" placeholder="本科 / 硕士" />
        </el-form-item>
        <div class="dialog-row">
          <el-form-item label="开始时间">
            <el-input v-model="eduForm.startDate" placeholder="2023.09" />
          </el-form-item>
          <el-form-item label="结束时间">
            <el-input v-model="eduForm.endDate" placeholder="2027.06" />
          </el-form-item>
        </div>
        <el-form-item label="补充说明">
          <el-input v-model="eduForm.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="eduDialog = false">取消</el-button>
        <el-button type="primary" @click="submitEdu">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="expDialog" :title="expForm.id ? '编辑经历' : '添加经历'" width="480px">
      <el-form label-position="top">
        <el-form-item label="经历类型"><el-select v-model="expForm.experienceType"><el-option v-for="g in experienceTypes" :key="g.type" :label="g.label" :value="g.type" /></el-select></el-form-item>
        <el-form-item :label="expForm.experienceType === 'PROJECT' ? '项目名称' : '单位名称'">
          <el-input v-model="expForm.company" />
        </el-form-item>
        <el-form-item label="担任角色">
          <el-input v-model="expForm.position" />
        </el-form-item>
        <div class="dialog-row">
          <el-form-item label="开始时间">
            <el-input v-model="expForm.startDate" placeholder="2025.03" />
          </el-form-item>
          <el-form-item label="结束时间">
            <el-input v-model="expForm.endDate" placeholder="2025.09" />
          </el-form-item>
        </div>
        <el-form-item label="做了什么">
          <el-input v-model="expForm.description" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="expDialog = false">取消</el-button>
        <el-button type="primary" @click="submitExp">保存</el-button>
      </template>
    </el-dialog>
    <el-dialog
      v-model="parseDialog"
      title="识别简历"
      width="560px"
      class="parse-dialog"
      @closed="resetParse"
    >
      <!-- 第一步：传文件 -->
      <div v-if="parsing" class="parsing">
        <el-icon class="is-loading parsing-icon"><Loading /></el-icon>
        <p class="parsing-title">正在读「{{ parseFile }}」</p>
        <p class="upload-hint">先把文字抽出来，再按字段归类，大概十几秒</p>
      </div>

      <div v-else-if="!parsed">
        <el-upload
          drag
          :auto-upload="false"
          :show-file-list="false"
          accept=".pdf,.docx,.txt"
          :on-change="onFilePicked"
        >
          <div class="upload-inner">
            <el-icon class="upload-icon"><UploadFilled /></el-icon>
            <p class="upload-title">把简历拖到这里，或点击选择</p>
            <p class="upload-hint">支持 PDF / Word（.docx）/ 纯文本，6MB 以内</p>
          </div>
        </el-upload>
        <p class="upload-note">
          选取文件后，系统会提取正文并交给 DeepSeek 识别。你可以先核对预览，再确认写入简历。
        </p>
      </div>

      <!-- 第二步：核对结果 -->
      <div v-else class="parsed">
        <div class="parsed-head">
          <span class="chip-ok">{{ parsed.source === 'LLM' ? '识别完成' : '本地规则识别的' }}</span>
          <span class="upload-hint">{{ parsed.textLength }} 字 · {{ parsed.fileName }}</span>
        </div>

        <div class="parsed-block">
          <p class="parsed-label">基本信息</p>
          <div class="parsed-grid">
            <div v-for="item in parsedFields" :key="item.key" class="parsed-cell">
              <span class="cell-k">{{ item.label }}</span>
              <span class="cell-v" :class="{ empty: !item.value }">{{ item.value || '没认出来' }}</span>
            </div>
          </div>
        </div>

        <div v-if="parsed.skills.length" class="parsed-block">
          <p class="parsed-label">技能标签 <span class="upload-hint">点一下可以去掉</span></p>
          <div class="skill-preview" style="margin-top: 8px">
            <span
              v-for="s in parsed.skills"
              :key="s.id"
              class="chip-tag chip-removable"
              @click="dropSkill(s.id)"
            >
              {{ s.name }} ×
            </span>
          </div>
        </div>

        <div v-if="parsed.unmatchedSkills.length" class="parsed-block">
          <p class="parsed-label">没对上技能库的</p>
          <p class="upload-hint" style="margin: 6px 0 0">
            {{ parsed.unmatchedSkills.join('、') }} —— 导入后在技能标签里手动选一下
          </p>
        </div>

        <div v-if="parsed.edus.length" class="parsed-block">
          <p class="parsed-label">教育经历</p>
          <div v-for="(e, i) in parsed.edus" :key="'e' + i" class="parsed-row">
            <el-checkbox v-model="pickEdus" :value="i" />
            <div>
              <p class="exp-title">{{ e.school }} · {{ e.major }}</p>
              <p class="exp-sub">{{ [e.degree, e.startDate && `${e.startDate} - ${e.endDate || '至今'}`].filter(Boolean).join(' · ') }}</p>
            </div>
          </div>
        </div>

        <div v-if="parsed.exps.length" class="parsed-block">
          <p class="parsed-label">核对经历分类</p>
          <div v-for="(e, i) in parsed.exps" :key="'x' + i" class="parsed-row">
            <el-checkbox v-model="pickExps" :value="i" />
            <el-select v-model="e.experienceType" style="width: 115px" aria-label="经历类型"><el-option v-for="g in experienceTypes" :key="g.type" :label="g.label" :value="g.type" /></el-select>
            <div>
              <p class="exp-title">{{ e.company }} · {{ e.position }}</p>
              <p class="exp-sub">{{ [e.startDate && `${e.startDate} - ${e.endDate || '至今'}`].filter(Boolean).join('') }}</p>
              <p v-if="e.description" class="exp-desc">{{ e.description }}</p>
            </div>
          </div>
        </div>

        <p v-for="(n, i) in parsed.notes" :key="'n' + i" class="parsed-note">· {{ n }}</p>
      </div>

      <template #footer>
        <el-button @click="parseDialog = false">{{ parsed ? '不用了' : '取消' }}</el-button>
        <el-button v-if="parsed && !parsing" type="primary" :loading="applying" @click="applyParsed">
          导入到简历
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Loading, MagicStick, Plus, UploadFilled } from '@element-plus/icons-vue'
import PageHeader from '../components/ui/PageHeader.vue'
import { jobApi, profileApi } from '../api'

const loading = ref(false)
const saving = ref(false)
const profile = reactive({})
const skillIds = ref([])
const allTags = ref([])
const cities = ref([])
const edus = ref([])
const exps = ref([])
const experienceTypes = [
  { type: 'INTERNSHIP', label: '实习经历' },
  { type: 'PROJECT', label: '项目经历' },
  { type: 'UNCLASSIFIED', label: '待分类经历' }
]
const experienceGroups = computed(() => experienceTypes.map(group => ({
  ...group, rows: exps.value.filter(row => (row.experienceType || 'UNCLASSIFIED') === group.type)
})).filter(group => group.type !== 'UNCLASSIFIED' || group.rows.length))
const completeness = ref(0)

const eduDialog = ref(false)
const eduForm = reactive({})
const expDialog = ref(false)
const expForm = reactive({})

const selectedSkillTags = computed(() =>
  allTags.value.filter((t) => skillIds.value.includes(t.id))
)

const progressColor = computed(() => {
  if (completeness.value >= 80) return 'var(--success)'
  if (completeness.value >= 50) return 'var(--brand)'
  return 'var(--warning)'
})

const completenessTip = computed(() => {
  if (completeness.value >= 80) return '差不多了，可以去投了'
  if (completeness.value >= 50) return '再补点细节，推荐会更准'
  return '信息太少，推荐基本靠猜'
})

const load = async () => {
  loading.value = true
  try {
    const [data, filters] = await Promise.all([profileApi.get(), jobApi.filters()])
    Object.assign(profile, data.profile || {})
    skillIds.value = (data.skills || []).map((t) => t.id)
    edus.value = data.edus || []
    exps.value = data.exps || []
    completeness.value = data.completeness
    allTags.value = filters.allTags || filters.tags
    cities.value = filters.cities
  } finally {
    loading.value = false
  }
}

const saveAll = async () => {
  saving.value = true
  try {
    await profileApi.save(profile)
    await profileApi.saveSkills(skillIds.value)
    ElMessage.success('简历已保存')
    await load()
  } finally {
    saving.value = false
  }
}

const openEdu = (row) => {
  Object.keys(eduForm).forEach((k) => delete eduForm[k])
  Object.assign(eduForm, row ? { ...row } : { school: '', major: '', degree: '本科' })
  eduDialog.value = true
}

const submitEdu = async () => {
  await profileApi.saveEdu(eduForm)
  eduDialog.value = false
  ElMessage.success('已保存')
  load()
}

const removeEdu = async (id) => {
  await ElMessageBox.confirm('确定删除这条教育经历？', '提示', { type: 'warning' })
  await profileApi.deleteEdu(id)
  load()
}

const openExp = (row, type) => {
  Object.keys(expForm).forEach((k) => delete expForm[k])
  Object.assign(expForm, row ? { ...row } : { company: '', position: '', experienceType: type })
  expDialog.value = true
}

const submitExp = async () => {
  await profileApi.saveExp(expForm)
  expDialog.value = false
  ElMessage.success('已保存')
  load()
}

const removeExp = async (id) => {
  await ElMessageBox.confirm('确定删除这条经历？', '提示', { type: 'warning' })
  await profileApi.deleteExp(id)
  load()
}

// ---------- 识别简历 ----------
const parseDialog = ref(false)
const parsing = ref(false)
const applying = ref(false)
const parseFile = ref('')
const parsed = ref(null)
const pickEdus = ref([])
const pickExps = ref([])

const openParse = () => {
  parseDialog.value = true
}

const resetParse = () => {
  parsing.value = false
  applying.value = false
  parseFile.value = ''
  parsed.value = null
  pickEdus.value = []
  pickExps.value = []
}

const parsedFields = computed(() => {
  const f = parsed.value?.fields || {}
  return [
    { key: 'realName', label: '姓名', value: f.realName },
    { key: 'school', label: '学校', value: f.school },
    { key: 'major', label: '专业', value: f.major },
    { key: 'degree', label: '学历', value: f.degree },
    { key: 'grade', label: '年级', value: f.grade },
    { key: 'expectCity', label: '期望城市', value: f.expectCity },
    { key: 'expectPosition', label: '期望方向', value: f.expectPosition },
    {
      key: 'salary',
      label: '期望日薪',
      value:
        f.expectSalaryMin || f.expectSalaryMax
          ? `${f.expectSalaryMin || '?'} - ${f.expectSalaryMax || '?'} 元`
          : ''
    },
    { key: 'expectDays', label: '每周天数', value: f.expectDays ? `${f.expectDays} 天` : '' },
    { key: 'selfIntro', label: '自我评价', value: f.selfIntro, wide: true }
  ]
})

const onFilePicked = async (uploadFile) => {
  const raw = uploadFile?.raw
  if (!raw) return
  if (raw.size > 6 * 1024 * 1024) {
    ElMessage.warning('文件超过 6MB，换一份小一点的')
    return
  }
  parseFile.value = raw.name
  parsing.value = true
  parsed.value = null
  try {
    const form = new FormData()
    form.append('file', raw)
    const data = await profileApi.parseResume(form)
    parsed.value = data
    pickEdus.value = (data.edus || []).map((_, i) => i)
    pickExps.value = (data.exps || []).map((_, i) => i)
    if (!data.fields?.realName) {
      ElMessage.warning('认出来的内容偏少，可能这份简历排版比较特殊，手动补几项吧')
    }
  } catch {
    // 请求拦截器已显示服务端返回的错误。
    parseFile.value = ''
  } finally {
    parsing.value = false
  }
}

const dropSkill = (id) => {
  parsed.value.skills = parsed.value.skills.filter((s) => s.id !== id)
}

const applyParsed = async () => {
  if (!parsed.value || applying.value) return
  applying.value = true
  try {
    const draft = parsed.value
    const fields = Object.fromEntries(Object.entries(draft.fields || {}).filter(
      ([, value]) => value !== '' && value !== 0 && value != null
    ))
    await profileApi.importResume({
      profile: { ...profile, ...fields },
      tagIds: [...new Set([...skillIds.value, ...draft.skills.map(s => s.id)])],
      edus: pickEdus.value.map(i => draft.edus[i]),
      exps: pickExps.value.map(i => draft.exps[i])
    })
    ElMessage.success('已导入，看看有没有要改的地方')
    parseDialog.value = false
    await load()
  } catch {
    // 请求拦截器已提示，保留预览供重试。
  } finally {
    applying.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: 16px;
  align-items: start;
}

.main-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.grid-form {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 16px;
}

.grid-form :deep(.el-form-item) {
  margin-bottom: 14px;
}

.salary-range {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
}

.salary-range :deep(.el-input-number) {
  flex: 1;
}

.dash {
  color: var(--text-hint);
}

.skill-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
  min-height: 22px;
}

.card-head-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.exp-item {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid var(--line-soft);
}

.exp-item:last-child {
  border-bottom: none;
}

.exp-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 500;
}

.exp-sub {
  margin: 3px 0 0;
  font-size: 12px;
  color: var(--text-hint);
}

.exp-desc {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.8;
  color: var(--text-sub);
}

.exp-ops {
  display: flex;
  gap: 10px;
  flex: none;
  font-size: 12px;
}

.side-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: sticky;
  top: 16px;
}

.tip-line {
  margin: 0 0 8px;
  font-size: 12px;
  line-height: 1.8;
  color: var(--text-sub);
}

.dialog-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

/* ---------- 识别简历 ---------- */
.upload-inner {
  padding: 18px 0 10px;
}

.upload-icon {
  font-size: 34px;
  color: var(--brand);
  opacity: 0.75;
}

.upload-title {
  margin: 10px 0 4px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-main);
}

.upload-hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-hint);
}

.upload-note {
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.8;
  color: var(--text-sub);
}

.parse-dialog :deep(.el-upload-dragger) {
  background: var(--surface-muted);
  border: 1px dashed var(--line);
  border-radius: 12px;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.parse-dialog :deep(.el-upload-dragger:hover) {
  border-color: var(--brand);
  background: var(--brand-soft);
}

.parsing {
  text-align: center;
  padding: 34px 0 26px;
}

.parsing-icon {
  font-size: 26px;
  color: var(--brand);
}

.parsing-title {
  margin: 12px 0 4px;
  font-size: 13.5px;
  color: var(--text-main);
}

.parsed {
  max-height: 58vh;
  overflow-y: auto;
  padding-right: 4px;
}

.parsed-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.chip-ok {
  font-size: 11.5px;
  padding: 2px 9px;
  border-radius: 999px;
  color: var(--brand);
  background: var(--brand-soft);
}

.parsed-block {
  padding: 12px 0;
  border-top: 1px dashed var(--line-soft);
}

.parsed-block:first-of-type {
  border-top: none;
  padding-top: 0;
}

.parsed-label {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-main);
}

.parsed-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 14px;
  margin-top: 8px;
}

.parsed-cell {
  display: flex;
  gap: 8px;
  font-size: 12.5px;
  line-height: 1.7;
  min-width: 0;
}

.parsed-cell:last-child {
  grid-column: 1 / -1;
}

.cell-k {
  color: var(--text-hint);
  flex: none;
  min-width: 56px;
}

.cell-v {
  color: var(--text-main);
  word-break: break-word;
}

.cell-v.empty {
  color: var(--text-hint);
  font-style: italic;
}

.chip-removable {
  cursor: pointer;
  transition: opacity 0.15s ease;
}

.chip-removable:hover {
  opacity: 0.6;
}

.parsed-row {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 8px 0 0;
}

.parsed-row :deep(.el-checkbox) {
  height: auto;
  margin-right: 0;
}

.parsed-note {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.8;
  color: var(--warning);
}
</style>
