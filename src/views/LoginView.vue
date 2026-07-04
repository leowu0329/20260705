<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'
import PasswordInput from '../components/PasswordInput.jsx'
import { showAlert } from '../utils/modal'

const authStore = useAuthStore()
const router = useRouter()
const email = ref('')
const password = ref('')

const handleLogin = async () => {
  try {
    await authStore.signIn(email.value, password.value)
    showAlert('成功', '登入成功！')
    router.push('/')
  } catch (error) {
    showAlert('登入失敗', error.message)
  }
}
</script>

<template>
  <div class="centered-container">
    <div class="card p-4 shadow" style="width: 100%; max-width: 400px;">
      <h3 class="text-center mb-4 fw-bold">會員登入</h3>
      <form @submit.prevent="handleLogin">
        <div class="mb-3">
          <label class="form-label">電子信箱</label>
          <input v-model="email" type="email" class="form-control" placeholder="example@mail.com" required />
        </div>
        <div class="mb-3">
          <label class="form-label">密碼</label>
          <PasswordInput v-model="password" placeholder="請輸入密碼" />
        </div>
        <div class="mb-3 text-end">
          <a href="#" @click.prevent="router.push('/forgot-password')">忘記密碼？</a>
        </div>
        <button type="submit" class="btn btn-primary w-100 mb-3">登入</button>
      </form>
      <div class="text-center">
        <a href="#" @click.prevent="router.push('/register')">沒有帳號？前往註冊</a>
      </div>
    </div>
  </div>
</template>