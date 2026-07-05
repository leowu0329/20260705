import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '../utils/supabase'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const session = ref(null)
  const isLoading = ref(true)

  // 全域側邊欄收合狀態
  const isSidebarCollapsed = ref(false)

  const isAuthenticated = computed(() => !!session.value)

  // 初始化並監聽 Auth 狀態
  function initializeAuth() {
    supabase.auth.getSession().then(({ data }) => {
      session.value = data.session
      user.value = data.session?.user || null
      isLoading.value = false
    })

    supabase.auth.onAuthStateChange((_event, _session) => {
      session.value = _session
      user.value = _session?.user || null
      isLoading.value = false
    })
  }

  // 切換側邊欄方法
  function toggleSidebar() {
    isSidebarCollapsed.value = !isSidebarCollapsed.value
  }

  // 1. 註冊 (含自訂欄位)
  async function signUp(email, password, metadata) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata }
    })
    if (error) throw error
    return data
  }

  // 2. 登入 (🟢 已修復此處換行符號 \n 造成的語法錯誤)
  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    
    // 嚴格檢查：若信箱未驗證，Supabase 預設可能仍會回傳 session，但依需求我們手動擋下
    if (data.user && !data.user.email_confirmed_at) {
      await signOutWithoutConfirm() // 清除未驗證的登入狀態
      throw new Error('帳號未驗證，請先至信箱收取驗證信！')
    }
    
    session.value = data.session
    user.value = data.user
    return data
  }

  // 4. 登出
  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    session.value = null
    user.value = null
  }

  async function signOutWithoutConfirm() {
    await supabase.auth.signOut()
    session.value = null
    user.value = null
  }

  // 5. 忘記密碼 (發送重設信)
  async function resetPasswordForEmail(email) {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/update-password',
    })
    if (error) throw error
    return data
  }

  // 7. 更改密碼
  async function updatePassword(newPassword) {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword
    })
    if (error) throw error
    return data
  }

  // 8. 修改個人訊息
  async function updateProfile(nickname) {
    const { data, error } = await supabase.auth.updateUser({
      data: { nickname: nickname }
    })
    if (error) throw error
    user.value = data.user
    return data
  }

  return {
    user,
    session,
    isLoading,
    isAuthenticated,
    isSidebarCollapsed, 
    initializeAuth,
    signUp,
    signIn,
    signOut,
    resetPasswordForEmail,
    updatePassword,
    updateProfile,
    toggleSidebar       
  }
})