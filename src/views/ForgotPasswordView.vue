<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { showAlert } from '../utils/modal'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()
const email = ref('')

const handleResetRequest = async () => {
  try {
    await authStore.resetPasswordForEmail(email.value)
    showAlert('發送成功', '重設密碼信件已寄出，請檢查您的信箱。')
  } catch (error) {
    showAlert('發送失敗', error.message)
  }
}
</script>

<template>
  <div class="centered-container">
    <div class="card p-4 shadow" style="width: 100%; max-width: 400px;">
      <h3 class="text-center mb-4 fw-bold">忘記密碼</h3>
      <form @submit.prevent="handleResetRequest">
        <div class="mb-4">
          <label class="form-label">請輸入您的電子信箱</label>
          <input v-model="email" type="email" class="form-control" placeholder="example@mail.com" required />
        </div>
        <button type="submit" class="btn btn-primary w-100 mb-3">發送重設密碼信</button>
      </form>
      <div class="text-center">
        <a href="#" @click.prevent="router.push('/login')">返回登入</a>
      </div>
    </div>
  </div>
</template>