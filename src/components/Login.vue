<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const email = ref('')
const password = ref('')

const handleLogin = async () => {
  try {
    await authStore.signIn(email.value, password.value)
    alert('登入成功！')
  } catch (error) {
    alert(`登入失敗: ${error.message}`)
  }
}
</script>

<template>
  <div class="login-container">
    <div v-if="authStore.user">
      <p>歡迎回來，{{ authStore.user.email }}</p>
      <button @click="authStore.signOut">登出</button>
    </div>
    
    <form v-else @submit.prevent="handleLogin">
      <input v-model="email" type="email" placeholder="電子郵件" required />
      <input v-model="password" type="password" placeholder="密碼" required />
      <button type="submit">登入</button>
    </form>
  </div>
</template>