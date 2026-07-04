<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'
import PasswordInput from '../components/PasswordInput.jsx'
import { showAlert } from '../utils/modal'

const authStore = useAuthStore()
const router = useRouter()
const newPassword = ref('')
const confirmPassword = ref('')

const handleUpdatePassword = async () => {
  if (newPassword.value !== confirmPassword.value) {
    showAlert('錯誤', '兩次輸入的新密碼不一致！')
    return
  }

  try {
    await authStore.updatePassword(newPassword.value)
    showAlert('成功', '密碼重設成功，請使用新密碼登入。')
    await authStore.signOut()
    router.push('/login')
  } catch (error) {
    showAlert('失敗', `重設失敗: ${error.message}`)
  }
}
</script>

<template>
  <div class="centered-container">
    <div class="card p-4 shadow" style="width: 100%; max-width: 400px;">
      <h3 class="text-center mb-4 fw-bold">重設新密碼</h3>
      <form @submit.prevent="handleUpdatePassword">
        <div class="mb-3">
          <label class="form-label">新密碼</label>
          <PasswordInput v-model="newPassword" placeholder="請輸入新密碼" />
        </div>
        <div class="mb-4">
          <label class="form-label">確認新密碼</label>
          <PasswordInput v-model="confirmPassword" placeholder="請再次輸入新密碼" />
        </div>
        <button type="submit" class="btn btn-primary w-100">更新密碼</button>
      </form>
    </div>
  </div>
</template>