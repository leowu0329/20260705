<script setup>
import { RouterView } from 'vue-router'
import SideBar from './components/SideBar.jsx'
import { useAuthStore } from './stores/auth'

const authStore = useAuthStore()
</script>

<template>
  <div class="d-flex h-100vh w-100 overflow-hidden">
    <SideBar />
    
    <main 
      class="flex-grow-1 w-100 min-vh-100" 
      :style="{ 
        // 當登入成功時，根據側邊欄收合狀態動態切換動態內距，未登入則為 0px
        paddingLeft: authStore.isAuthenticated 
          ? (authStore.isSidebarCollapsed ? '80px' : '250px') 
          : '0px', 
        // 🟢 核心：讓寬度縮放與側邊欄動畫（0.3秒）完全保持同步平滑過渡
        transition: 'padding-left 0.3s ease-in-out' 
      }"
    >
      <RouterView />
    </main>
  </div>
</template>

<style>
/* 全域基礎重設 */
html, body, #app, .h-100vh {
  height: 100vh;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

*, *:before, *:after {
  box-sizing: inherit;
}

/* 🟢 右側藍色背景容器：現在會隨著外層 <main> 的 padding 動態推擠，自動調整為最適大小 */
.centered-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  width: 100%;
  /* 您原本的藍色背景色或系統底色，可根據需求微調 */
  background-color: #f8f9fa; 
  padding: 2rem;
  overflow-y: auto;
}
</style>