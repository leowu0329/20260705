<script setup>
import { RouterView } from 'vue-router'
import SideBar from './components/SideBar.jsx'
import { useAuthStore } from './stores/auth'

const authStore = useAuthStore()
</script>

<template>
  <div class="d-flex h-100vh w-100">
    <SideBar />
    
    <main 
      class="flex-grow-1 w-100" 
      :style="{ paddingLeft: authStore.isAuthenticated ? 'var(--sidebar-width, 250px)' : '0px', transition: 'padding 0.3s' }"
    >
      <RouterView />
    </main>
  </div>
</template>

<style>
html, body, #app, .h-100vh {
  height: 100vh;
  margin: 0;
}
/* 讓全域字體垂直水平置中的通用工具類別 */
.centered-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  width: 100%;
  background-color: #f8f9fa;
}
</style>