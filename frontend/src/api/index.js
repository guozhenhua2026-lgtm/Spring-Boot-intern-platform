import request from './request'

export const authApi = {
  login: (data) => request.post('/auth/login', data),
  register: (data) => request.post('/auth/register', data),
  me: () => request.get('/auth/me')
}

export const jobApi = {
  syncSources: () => request.get('/jobs/sync-sources'),
  list: (params) => request.get('/jobs', { params }),
  detail: (id) => request.get(`/jobs/${id}`),
  recommend: (params) => request.get('/jobs/recommend', { params }),
  filters: () => request.get('/jobs/filters'),
  overview: () => request.get('/jobs/overview')
}

export const profileApi = {
  get: () => request.get('/profile'),
  save: (data) => request.put('/profile', data),
  saveSkills: (tagIds) => request.put('/profile/skills', { tagIds }),
  importResume: (draft) => request.post('/profile/resume/import', draft),
  saveEdu: (data) => request.post('/profile/edu', data),
  deleteEdu: (id) => request.delete(`/profile/edu/${id}`),
  saveExp: (data) => request.post('/profile/exp', data),
  deleteExp: (id) => request.delete(`/profile/exp/${id}`),
  // 识别简历：传文件上去，返回识别出来的字段草稿（不落库）
  parseResume: (formData) =>
    request.post('/profile/resume/parse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 90000
    })
}

export const actionApi = {
  favorite: (jobId) => request.post(`/favorites/${jobId}`),
  unfavorite: (jobId) => request.delete(`/favorites/${jobId}`),
  favorites: () => request.get('/favorites'),
  apply: (jobId, data) => request.post(`/applies/${jobId}`, data || {}),
  applies: () => request.get('/applies'),
  updateApply: (id, status, remark) =>
    request.put(`/applies/${id}`, null, { params: { status, remark } }),
  deleteApply: (id) => request.delete(`/applies/${id}`),
  funnel: () => request.get('/applies/funnel'),
  subscriptions: () => request.get('/subscriptions'),
  saveSubscription: (data) => request.post('/subscriptions', data),
  deleteSubscription: (id) => request.delete(`/subscriptions/${id}`),
  notices: () => request.get('/notices'),
  unread: () => request.get('/notices/unread'),
  readAll: () => request.put('/notices/read-all')
}

export const adminApi = {
  stats: () => request.get('/admin/stats'),
  dedup: (threshold) => request.post('/admin/dedup', null, { params: { threshold } }),
  reextract: () => request.post('/admin/reextract'),
  importCsv: (formData) =>
    request.post('/admin/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  jobs: (params) => request.get('/admin/jobs', { params }),
  runSubscribe: () => request.post('/admin/subscribe/run'),
  sync: () => request.post('/admin/sync'),
  syncStatus: () => request.get('/admin/sync/status')
}

export const aiApi = {
  interviewTurn: (jobId, history, useResume = false) => request.post('/ai/interview-turn', history, { params: { jobId, useResume }, timeout: 60000 }),
  interviewReview: (jobId, answers) => request.post('/ai/interview-review', answers, { params: { jobId }, timeout: 60000 }),
  interviewPrep: (jobId) => request.post('/ai/interview-prep', null, { params: { jobId }, timeout: 60000 }),
  tags: (text) => request.post('/ai/tags', { text })
}

// 在线编程判题：python / sql / shell / java 走后端本机执行
export const codeApi = {
  languages: () => request.get('/code/languages'),
  run: (payload) => request.post('/code/run', payload, { timeout: 30000 })
}
