import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/Login.vue'),
    meta: { public: true }
  },
  {
    path: '/',
    component: () => import('../layout/MainLayout.vue'),
    children: [
      { path: '', redirect: '/jobs' },
      { path: 'jobs', name: 'jobs', component: () => import('../views/JobList.vue') },
      { path: 'schedule', name: 'schedule', component: () => import('../views/Schedule.vue') },
      { path: 'jobs/:id', name: 'jobDetail', component: () => import('../views/JobDetail.vue') },
      { path: 'recommend', name: 'recommend', component: () => import('../views/Recommend.vue') },
      { path: 'reports', name: 'reports', component: () => import('../views/InterviewReports.vue') },
      { path: 'practice', name: 'practice', component: () => import('../views/Practice.vue') },
      { path: 'practice/favorites', name: 'practiceFavorites', component: () => import('../views/Practice.vue') },
      { path: 'coding', name: 'coding', component: () => import('../views/Coding.vue') },
      { path: 'profile', name: 'profile', component: () => import('../views/Profile.vue') },
      { path: 'favorites', name: 'favorites', component: () => import('../views/Favorites.vue') },
      { path: 'applies', name: 'applies', component: () => import('../views/Applies.vue') },
      { path: 'admin', name: 'admin', component: () => import('../views/Admin.vue') }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/jobs' }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  if (to.meta.public) {
    return true
  }
  if (!localStorage.getItem('token')) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  return true
})

export default router
