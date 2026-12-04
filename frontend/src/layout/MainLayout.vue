<template>
  <div class="layout">
    <a class="skip-link" href="#workspace-content">跳到页面内容</a>
    <header class="topbar">
      <div class="topbar-inner">
      <div class="crumb">
        <router-link class="mobile-brand" to="/jobs" aria-label="拾职 · 岗位广场">
          <span class="brand-symbol"><el-icon><Position /></el-icon></span>
        </router-link>
        <span class="crumb-parent">工作台</span>
        <span class="crumb-divider" aria-hidden="true">/</span>
        <strong>{{ pageTitle }}</strong>
      </div>
      <div class="top-right">
        <span class="today"><el-icon><Calendar /></el-icon>{{ today }}</span>
        <el-popover placement="bottom-end" width="min(320px, 94vw)" trigger="click" @show="loadNotices">
          <template #reference>
            <button type="button" class="icon-button bell" :aria-label="unread ? `站内通知，${unread} 条未读` : '站内通知'">
              <el-badge :value="unread" :max="99" :hidden="unread === 0">
                <el-icon><Bell /></el-icon>
              </el-badge>
            </button>
          </template>
          <div class="notice-head">
            <span>站内通知</span>
            <el-link type="primary" :underline="false" @click="markAllRead">全部已读</el-link>
          </div>
          <el-empty v-if="notices.length === 0" description="暂时没有新消息" :image-size="60" />
          <div v-else class="notice-list">
            <div v-for="n in notices" :key="n.id" class="notice-item">
              <p class="notice-title">
                {{ n.title }}
                <span v-if="!n.isRead" class="unread-dot"></span>
              </p>
              <p class="notice-content">{{ n.content }}</p>
              <p class="notice-time">{{ n.createTime }}</p>
            </div>
          </div>
        </el-popover>
        <button
          ref="menuButton"
          type="button"
          class="icon-button menu-button"
          :aria-label="menuOpen ? '收起工作台导航' : '打开工作台导航'"
          :aria-expanded="menuOpen"
          aria-controls="workspace-navigation"
          @click="menuOpen = !menuOpen"
        >
          <el-icon><Close v-if="menuOpen" /><Expand v-else /></el-icon>
        </button>
      </div>
      </div>
    </header>

    <aside id="workspace-navigation" class="sidebar" :class="{ 'is-open': menuOpen }" @keydown.esc="closeMenu">
      <router-link to="/jobs" class="logo" aria-label="拾职 · 岗位广场">
        <span class="brand-symbol"><el-icon><Position /></el-icon></span>
        <span class="logo-text">
          <strong class="logo-name">拾职</strong>
          <span class="logo-sub">实习岗位平台</span>
        </span>
      </router-link>

      <div class="side-kicker">{{ userStore.isAdmin() ? '管理工作台' : '学生工作台' }}</div>
      <nav class="workspace-nav" aria-label="工作台导航">
        <el-menu :default-active="activeMenu" router class="side-menu" @select="closeMenu">
          <el-menu-item v-for="item in navigation" :key="item.path" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.title }}</span>
          </el-menu-item>
        </el-menu>
      </nav>

      <div class="side-foot">
        <el-avatar :size="36" class="avatar">{{ avatarText }}</el-avatar>
        <div class="user-info">
          <p class="user-name">{{ userStore.user?.nickname || '同学' }}</p>
          <p class="user-role">{{ userStore.isAdmin() ? '管理员' : '学生' }}</p>
        </div>
        <el-tooltip content="退出登录" placement="top">
          <button type="button" class="icon-button logout" aria-label="退出登录" @click="logout">
            <el-icon><SwitchButton /></el-icon>
          </button>
        </el-tooltip>
      </div>
    </aside>

    <main id="workspace-content" class="content" tabindex="-1">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <keep-alive include="JobList">
            <component :is="Component" />
          </keep-alive>
        </transition>
      </router-view>
    </main>

    <ChatWidget />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Bell,
  Calendar,
  Collection,
  Close,
  DataAnalysis,
  Document,
  EditPen,
  Cpu,
  Expand,
  Position,
  Search,
  Star,
  SwitchButton,
  User
} from '@element-plus/icons-vue'
import { actionApi } from '../api'
import { userStore } from '../store/user'
import ChatWidget from '../components/chat/ChatWidget.vue'

const route = useRoute()
const router = useRouter()

const activeMenu = computed(() => route.name === 'practiceFavorites' ? '/practice' : '/' + (route.path.split('/')[1] || 'jobs'))
const avatarText = computed(() => (userStore.user?.nickname || '同').slice(0, 1))

const pages = [
  { path: '/jobs', title: '岗位广场', icon: Search },
  { path: '/schedule', title: '招聘日程', icon: Calendar },
  { path: '/recommend', title: '为我推荐', icon: Star },
  { path: '/reports', title: '面试报告', icon: EditPen },
  { path: '/practice', title: '计算机八股练习', icon: EditPen },
  { path: '/coding', title: '在线编程', icon: Cpu },
  { path: '/favorites', title: '我的收藏', icon: Collection },
  { path: '/applies', title: '投递记录', icon: Document },
  { path: '/profile', title: '我的简历', icon: User },
  { path: '/admin', title: '数据看板', icon: DataAnalysis }
]

const navigation = computed(() => pages.filter(item => item.path !== '/admin' || userStore.isAdmin()))
const pageTitle = computed(() => {
  if (route.name === 'jobDetail') return '岗位详情'
  return navigation.value.find(item => item.path === activeMenu.value)?.title || '拾职'
})
const menuOpen = ref(false)
const menuButton = ref(null)
const closeMenu = () => {
  if (menuOpen.value) {
    menuOpen.value = false
    menuButton.value?.focus()
  }
}
watch(() => route.path, closeMenu)

const today = new Date().toLocaleDateString('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long'
})

const unread = ref(0)
const notices = ref([])

const loadUnread = async () => {
  try {
    unread.value = await actionApi.unread()
  } catch (e) {
    unread.value = 0
  }
}

const loadNotices = async () => {
  notices.value = await actionApi.notices()
}

const markAllRead = async () => {
  await actionApi.readAll()
  unread.value = 0
  await loadNotices()
}

const logout = () => {
  userStore.logout()
  router.push('/login')
}

onMounted(loadUnread)
</script>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: clamp(188px, 17vw, 236px) minmax(0, 1fr);
  grid-template-rows: 64px 1fr;
  grid-template-areas: 'side header' 'side content';
  min-height: 100vh;
  background: var(--page-bg);
}

.skip-link {
  position: fixed;
  z-index: 100;
  top: 8px;
  left: 12px;
  padding: 10px 16px;
  border-radius: 8px;
  background: var(--brand-deep);
  color: white;
  transform: translateY(-160%);
}
.skip-link:focus { transform: translateY(0); }

.sidebar {
  grid-area: side;
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--line);
  background: #fcfcfa;
}

.logo {
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: 11px;
  margin: 24px 20px 36px;
}

/* 品牌标记：之前这里是个没有样式的裸图标，看着像没做完 */
.brand-symbol {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--brand);
  color: #ffffff;
  font-size: 20px;
  transition: background-color 0.18s ease;
}

.logo:hover .brand-symbol {
  background: var(--brand-deep);
}

.logo-text { display: grid; gap: 4px; }
.logo-name {
  font-family: var(--font-display);
  font-size: 22px;
  line-height: 1;
  letter-spacing: .06em;
  color: var(--brand-deep);
}
.logo-sub {
  font-size: 11px;
  letter-spacing: .07em;
  color: var(--text-sub);
}

.side-kicker {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 22px 12px;
  color: var(--text-hint);
  font-size: 11px;
  letter-spacing: .07em;
}
.side-kicker::after { content: ''; flex: 1; height: 1px; background: var(--line); }

.workspace-nav { min-height: 0; overflow-y: auto; }
.side-menu {
  border: 0;
  padding: 0 12px;
  background: transparent;
  --el-menu-bg-color: transparent;
  --el-menu-text-color: var(--text-sub);
  --el-menu-hover-bg-color: #eceee3;
  --el-menu-active-color: white;
}

.side-menu :deep(.el-menu-item) {
  position: relative;
  height: 44px;
  line-height: 44px;
  margin-bottom: 4px;
  border-radius: 8px;
  padding: 0 16px;
  gap: 10px;
  font-size: 14px;
  transition: color .16s ease, background-color .16s ease;
}
.side-menu :deep(.el-menu-item .el-icon) { margin: 0; width: 19px; font-size: 18px; }
.side-menu :deep(.el-menu-item:hover) { color: var(--brand-deep); }
.side-menu :deep(.el-menu-item.is-active) {
  background: var(--brand-soft);
  color: var(--brand-deep);
  font-weight: 600;
}
.side-menu :deep(.el-menu-item.is-active)::before {
  content: '';
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 12px;
  width: 2px;
  border-radius: 2px;
  background: var(--brand);
}

.side-foot {
  margin: auto 15px 0;
  padding: 18px 2px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-top: 1px solid var(--line);
}
.avatar { background: #e2e8d7; color: var(--brand-deep); font-weight: 650; }
.user-info { min-width: 0; flex: 1; }
.user-info p { margin: 0; }
.user-name {
  color: var(--text-main);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.user-info .user-role { margin-top: 2px; font-size: 11px; color: var(--text-hint); }

.topbar {
  grid-area: header;
  display: flex;
  align-items: center;
  min-width: 0;
  border-bottom: 1px solid var(--line);
  background: var(--card-bg);
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  column-gap: 12px;
  width: min(100%, var(--page-max));
  margin: 0 auto;
  padding: 0 clamp(22px, 3.2vw, 48px);
}
.crumb, .top-right, .today { display: flex; align-items: center; }
.crumb { gap: 12px; font-size: 13px; }
.crumb-parent, .today { color: var(--text-hint); }
.crumb-divider { color: #aaafa1; }
.crumb strong { color: var(--brand-deep); font-weight: 650; }
.top-right { gap: 16px; }
.today { font-size: 12px; gap: 7px; }
.today .el-icon { font-size: 15px; }
.icon-button {
  display: inline-grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: none;
  border-radius: 9px;
  background: transparent;
  cursor: pointer;
  color: var(--text-sub);
  font-size: 18px;
}
.icon-button:hover, .icon-button[aria-expanded='true'] { color: var(--brand-deep); background: var(--brand-soft); }
.bell :deep(.el-badge) { display: flex; }
.bell :deep(.el-badge__content) { background: #b44721; }
.mobile-brand, .menu-button { display: none; }
.content { grid-area: content; min-width: 0; }
.content:focus { outline: 0; }

.notice-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 2px 0 10px;
  border-bottom: 1px solid var(--line);
  font-weight: 600;
}
.notice-list { max-height: 320px; overflow-y: auto; }
.notice-item { padding: 10px 0; border-bottom: 1px solid var(--line); }
.notice-item:last-child { border: 0; }
.notice-title { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 13px; font-weight: 600; }
.unread-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
.notice-content, .notice-time { margin: 4px 0 0; font-size: 12px; color: var(--text-sub); line-height: 1.6; }
.notice-time { font-size: 11px; color: var(--text-hint); }

@media (max-width: 860px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto 1fr;
    grid-template-areas: 'header' 'side' 'content';
  }
  .topbar { min-height: 60px; }
  .topbar-inner { padding: 0 16px; }
  .mobile-brand, .menu-button { display: inline-grid; }
  .mobile-brand .brand-symbol { width: 32px; height: 32px; font-size: 21px; border-radius: 8px; }
  .crumb-parent, .crumb-divider, .logo, .side-kicker { display: none; }
  .top-right { gap: 4px; }
  .icon-button { width: 44px; height: 44px; }
  .today { margin-right: 8px; }
  .sidebar {
    position: static;
    display: none;
    height: auto;
    border: 0;
    border-bottom: 1px solid var(--line);
  }
  .sidebar.is-open { display: flex; }
  .side-menu {
    padding: 12px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 3px;
  }
  .side-menu::after, .side-menu::before { display: none; }
  .side-menu :deep(.el-menu-item) { margin: 0; }
  .side-foot { margin: 0 16px; padding: 7px 0; }
}
@media (max-width: 510px) { .today { display: none; } }
</style>
