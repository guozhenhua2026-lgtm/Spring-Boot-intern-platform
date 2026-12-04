import { reactive } from 'vue'

export const userStore = reactive({
  user: JSON.parse(localStorage.getItem('user') || 'null'),

  setUser(user) {
    this.user = user
    if (user) {
      localStorage.setItem('user', JSON.stringify(user))
    }
  },

  logout() {
    this.user = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },

  isLogin() {
    return !!localStorage.getItem('token')
  },

  isAdmin() {
    return this.user?.role === 'ADMIN'
  }
})
