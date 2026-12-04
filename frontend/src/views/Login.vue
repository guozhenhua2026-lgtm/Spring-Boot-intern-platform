<template>
  <div class="login-page">
    <div class="login-card">
      <div class="brand-side">
        <AuroraScene class="cover-art" />
        <div class="brand-mark">拾职</div>
        <h1 class="brand-title">实习岗位<br />搜索与推荐</h1>
        <p class="brand-sub">
          按岗位要求和个人简历计算匹配度，并记录收藏与投递进展。
        </p>
      </div>

      <div class="form-side">
        <div class="form-head">
          <h2>{{ mode === 'login' ? '欢迎回来' : '注册新账号' }}</h2>
          <p class="hint">
            {{ mode === 'login' ? '登录后查看为你排序的岗位' : '注册后先填简历，推荐才准' }}
          </p>
        </div>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent>
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" size="large" :prefix-icon="User" />
          </el-form-item>
          <el-form-item v-if="mode === 'register'" label="昵称" prop="nickname">
            <el-input v-model="form.nickname" placeholder="怎么称呼你" size="large" :prefix-icon="Avatar" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="至少 6 位"
              size="large"
              show-password
              :prefix-icon="Lock"
              @keyup.enter="submit"
            />
          </el-form-item>

          <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="submit">
            {{ mode === 'login' ? '登 录' : '注册并进入' }}
          </el-button>
        </el-form>

        <div class="switch-line">
          <span class="hint">{{ mode === 'login' ? '还没有账号？' : '已经有账号了？' }}</span>
          <el-link type="primary" :underline="false" @click="toggleMode">
            {{ mode === 'login' ? '去注册' : '去登录' }}
          </el-link>
        </div>

        <div class="demo-box">
          <p class="demo-title">演示账号</p>
          <div class="demo-actions">
            <el-button size="small" plain @click="useDemo('student')">学生 student / 123456</el-button>
            <el-button size="small" plain @click="useDemo('admin')">管理员 admin / 123456</el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import AuroraScene from '../components/bits/AuroraScene.vue'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Avatar, Lock, User } from '@element-plus/icons-vue'
import { authApi } from '../api'
import { userStore } from '../store/user'

const router = useRouter()
const route = useRoute()

const mode = ref('login')
const loading = ref(false)
const formRef = ref()
const form = reactive({ username: 'student', password: '123456', nickname: '' })

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, min: 6, message: '密码至少 6 位', trigger: 'blur' }]
}

const toggleMode = () => {
  mode.value = mode.value === 'login' ? 'register' : 'login'
}

const useDemo = (name) => {
  mode.value = 'login'
  form.username = name
  form.password = '123456'
}

const submit = async () => {
  await formRef.value.validate()
  loading.value = true
  try {
    const data =
      mode.value === 'login'
        ? await authApi.login({ username: form.username, password: form.password })
        : await authApi.register({
            username: form.username,
            password: form.password,
            nickname: form.nickname || form.username
          })
    localStorage.setItem('token', data.token)
    userStore.setUser(data)
    ElMessage.success(mode.value === 'login' ? `欢迎回来，${data.nickname}` : '注册成功')
    router.push(route.query.redirect || '/jobs')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--page-bg);
  padding: 32px 24px;
}

.login-card {
  display: grid;
  grid-template-columns: 420px 440px;
  background: #ffffff;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  overflow: hidden;
  box-shadow: none;
  animation: login-in 0.3s var(--ease-out) both;
}

@keyframes login-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

.brand-side {
  position: relative;
  overflow: hidden;
  background: #153b2c;
  padding: 48px 42px;
  display: flex;
  flex-direction: column;
  color: var(--text-main);
}

.brand-side .cover-art { inset: 0; }
.brand-side > :not(.cover-art) { position: relative; z-index: 1; }

.brand-mark {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: var(--brand-soft);
  color: var(--brand);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
}

.brand-title {
  position: relative;
  z-index: 1;
  font-family: var(--font-display);
  font-size: 31px;
  line-height: 1.45;
  margin: 30px 0 12px;
  font-weight: 600;
  color: #fffdf3;
}

.brand-sub {
  font-size: 13px;
  line-height: 1.9;
  color: #dce9d9;
  margin: 0 0 22px;
}

.form-side {
  padding: 48px 42px;
}

.form-head h2 {
  font-family: var(--font-display);
  font-size: 25px;
  margin: 0 0 6px;
  font-weight: 600;
}

.form-head {
  margin-bottom: 22px;
}

.submit-btn {
  width: 100%;
  margin-top: 6px;
  letter-spacing: 2px;
}

.switch-line {
  margin-top: 14px;
  text-align: center;
}

.demo-box {
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px dashed var(--line);
}

.demo-title {
  font-size: 12px;
  color: var(--text-hint);
  margin: 0 0 8px;
}

.demo-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.demo-actions :deep(.el-button) {
  min-height: 34px;
  border-color: var(--line);
  background: var(--surface-muted);
  color: var(--text-sub);
}

.demo-actions :deep(.el-button:hover) {
  border-color: var(--brand);
  color: var(--brand);
  background: var(--brand-soft);
}

@media (max-width: 900px) {
  .login-card {
    width: min(100%, 480px);
    grid-template-columns: 1fr;
  }

  .brand-side {
    padding: 18px 24px;
    min-height: 76px;
  }
  /* 76px 的横条放不下 3D 场景，留着反而像块污渍，直接收掉 */
  .brand-side .cover-art { display: none; }
  .brand-side .brand-title, .brand-side .brand-sub {
    display: none;
  }

  .form-side {
    padding: 38px 30px;
  }
}
</style>
