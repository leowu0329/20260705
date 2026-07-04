import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { requiresAuth: true } // 規範：在登入成功前嚴禁訪問首頁
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { requiresGuest: true } // 規範：登入後必須登出才可以回到登入頁
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { requiresGuest: true } // 規範：登入後必須登出才可以回到註冊頁
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/views/ForgotPasswordView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/update-password',
      name: 'update-password',
      component: () => import('@/views/UpdatePasswordView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/views/ProfileView.vue'),
      meta: { requiresAuth: true }
    },
    // 新增 IPQC 路由項目
    {
      path: '/ipqc',
      name: 'ipqc',
      component: () => import('@/views/IPQC/IPQC_list.vue'),
      meta: { requiresAuth: true } // 限制必須登入成功才可以訪問
    }
  ]
})

// 全域導航守衛 (Route Guards)
// ✨ 修正後的 src/router/index.js 守衛區塊 ✨
router.beforeEach(async (to, from) => { // 移除第三個參數 next
  const authStore = useAuthStore()
  
  // 1. 如果 Supabase 還在初始化（讀取本地 JWT 中），則等待它完成
  if (authStore.isLoading) {
    authStore.initializeAuth()
    await new Promise((resolve) => {
      const unwatch = authStore.$subscribe((mutation, state) => {
        if (!state.isLoading) {
          unwatch()
          resolve()
        }
      })
      if (!authStore.isLoading) {
        unwatch()
        resolve()
      }
    })
  }

  const isLoggedIn = authStore.isAuthenticated

  // 2. 嚴格路由檢查邏輯 (改用 return 替代 next)
  if (to.meta.requiresAuth && !isLoggedIn) {
    // 規範：未登入成功，嚴禁訪問首頁，直接強制重導向到登入畫面
    return '/login'
  }
  
  if (to.meta.requiresGuest && isLoggedIn) {
    // 規範：登入後必須登出才可以回到註冊或登入畫面
    return '/'
  }

  // 允許通行（不 return 任何東西或 return true 代表放行）
  return true
})

export default router