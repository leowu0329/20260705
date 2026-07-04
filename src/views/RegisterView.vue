<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'
import PasswordInput from '../components/PasswordInput.jsx'
import { showAlert } from '../utils/modal'

const authStore = useAuthStore()
const router = useRouter()

const username = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')

const handleRegister = async () => {
  if (password.value !== confirmPassword.value) {
    showAlert('註冊失敗', '兩次輸入的密碼不一致！')
    return
  }

  try {
    // 將自訂的帳號（username）放入 metadata
    await authStore.signUp(email.value, password.value, { username: username.value })
    showAlert('註冊成功', '驗證信已寄出，請至您的信箱驗證帳號後再行登入。')
    router.push('/login')
  } catch (error) {
    showAlert('註冊失敗', error.message)
  }
}
</script>

<template>
  <div class="centered-container">
    <div class="card p-4 shadow" style="width: 100%; max-width: 400px;">
      <h3 class="text-center mb-4 fw-bold">帳號註冊</h3>
      <form @submit.prevent="handleRegister">
        <div class="mb-3">
          <label class="form-label">帳號</label>
          <input v-model="username" type="text" class="form-control" placeholder="請輸入帳號" required />
        </div>
        <div class="mb-3">
          <label class="form-label">電子信箱</label>
          <input v-model="email" type="email" class="form-control" placeholder="example@mail.com" required />
        </div>
        <div class="mb-3">
          <label class="form-label">密碼</label>
          <PasswordInput v-model="password" placeholder="請輸入密碼" />
        </div>
        <div class="mb-3">
          <label class="form-label">再確認密碼</label>
          <PasswordInput v-model="confirmPassword" placeholder="請再次輸入密碼" />
        </div>
        <button type="submit" class="btn btn-primary w-100 mb-3">註冊</button>
      </form>
      <div class="text-center">
        <a href="#" @click.prevent="router.push('/login')">已有帳號？前往登入</a>
      </div>
    </div>
  </div>
</template>