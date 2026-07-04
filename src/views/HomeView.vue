<script setup>
import { onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()

// 取得當前登入使用者的 MetaData 訊息（用於歡迎詞）
const username = authStore.user?.user_metadata?.username || '會員'
const nickname = authStore.user?.user_metadata?.nickname || ''
</script>

<template>
  <div class="centered-container px-3">
    <div class="card p-5 shadow-sm text-center border-0 bg-white" style="width: 100%; max-width: 550px; border-radius: 12px;">
      
      <div class="mb-4">
        <i class="bi bi-shield-check text-success" style="font-size: 4rem;"></i>
      </div>

      <h2 class="fw-bold mb-3 text-dark">
        歡迎回來，{{ nickname || username }}！
      </h2>
      
      <p class="text-muted mb-4 fs-5">
        您已成功通過 JWT 安全驗證，順利進入系統首頁。
      </p>

      <hr class="my-4 text-secondary opacity-25" />

      <div class="bg-light p-3 rounded text-start mb-4">
        <div class="d-flex align-items-center mb-2">
          <i class="bi bi-envelope-fill text-primary me-3 fs-5"></i>
          <div>
            <small class="text-muted d-block">綁定信箱</small>
            <span class="fw-medium text-break">{{ authStore.user?.email }}</span>
          </div>
        </div>
        
        <div class="d-flex align-items-center">
          <i class="bi bi-clock-history text-primary me-3 fs-5"></i>
          <div>
            <small class="text-muted d-block">本次登入時間</small>
            <span class="fw-medium">
              {{ new Date(authStore.user?.last_sign_in_at).toLocaleString('zh-TW') }}
            </span>
          </div>
        </div>
      </div>

      <p class="text-secondary small mb-0">
        <i class="bi bi-info-circle me-1"></i>
        您可以透過左側的收合式選單（SideBar）來修改個人訊息或更改密碼。
      </p>
      
    </div>
  </div>
</template>

<style scoped>
/* 專屬首頁的微調樣式 */
.card {
  transition: transform 0.3s ease;
}
.card:hover {
  transform: translateY(-2px);
}
</style>