import { defineComponent } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useRouter, useRoute } from 'vue-router'

export default defineComponent({
  name: 'SideBar',
  setup() {
    const authStore = useAuthStore()
    const router = useRouter()
    const route = useRoute() // 用於判定目前處於哪個路徑以高亮選單

    const handleSignOut = async () => {
      if (confirm('您確定要登出系統嗎？')) {
        try {
          await authStore.signOut()
          router.push('/login')
        } catch (error) {
          alert('登出失敗: ' + error.message)
        }
      }
    }

    // 輔助函式：判斷是否為目前選中的路由，套用 Bootstrap 的 active 樣式
    const isActive = (path) => route.path === path ? 'active bg-primary' : 'text-white'

    return () => {
      // 規範：側邊欄只有在登入成功後才可以顯示
      if (!authStore.isAuthenticated) return null

      return (
        <div 
          class="d-flex flex-column flex-shrink-0 p-3 bg-dark text-white h-100 position-fixed start-0 top-0"
          style={{ width: authStore.isSidebarCollapsed ? '80px' : '250px', transition: 'width 0.3s', zIndex: 1050 }}
        >
          <div class="d-flex align-items-center justify-content-between mb-4">
            {!authStore.isSidebarCollapsed && <span class="fs-4 fw-bold text-truncate">會員系統</span>}
            <button class="btn btn-sm btn-outline-light ms-auto" onClick={authStore.toggleSidebar}>
              <i class={authStore.isSidebarCollapsed ? 'bi bi-arrow-right-short' : 'bi bi-arrow-left-short'}></i>
            </button>
          </div>
          
          <hr />
          
          <ul class="nav nav-pills flex-column mb-auto">
            {/* 首頁 */}
            <li class="nav-item mb-2">
              <a href="#" class={`nav-link d-flex align-items-center ${isActive('/')}`} onClick={() => router.push('/')}>
                <i class="bi bi-house-door me-3 fs-5 text-center" style={{ width: '24px' }}></i>
                {!authStore.isSidebarCollapsed && <span>首頁</span>}
              </a>
            </li>

            {/* IPQC 巡檢系統 */}
            <li class="nav-item mb-2">
              <a href="#" class={`nav-link d-flex align-items-center ${isActive('/ipqc')}`} onClick={() => router.push('/ipqc')}>
                <i class="bi bi-clipboard-check me-3 fs-5 text-center" style={{ width: '24px' }}></i>
                {!authStore.isSidebarCollapsed && <span>IPQC 巡檢系統</span>}
              </a>
            </li>

            {/* 修改個人訊息 */}
            <li class="nav-item mb-2">
              <a href="#" class={`nav-link d-flex align-items-center ${isActive('/profile')}`} onClick={() => router.push('/profile')}>
                <i class="bi bi-person-gear me-3 fs-5 text-center" style={{ width: '24px' }}></i>
                {!authStore.isSidebarCollapsed && <span>修改個人訊息</span>}
              </a>
            </li>

            {/* 更改密碼 */}
            <li class="nav-item mb-2">
              <a href="#" class={`nav-link d-flex align-items-center ${isActive('/update-password')}`} onClick={() => router.push('/update-password')}>
                <i class="bi bi-key me-3 fs-5 text-center" style={{ width: '24px' }}></i>
                {!authStore.isSidebarCollapsed && <span>更改密碼</span>}
              </a>
            </li>
          </ul>
          
          <hr />
          {/* 登出 (🟢 已修正此處的反斜線語法錯誤) */}
          <div class="nav-item">
            <a href="#" class="nav-link text-danger d-flex align-items-center" onClick={handleSignOut}>
              <i class="bi bi-box-arrow-right me-3 fs-5 text-center" style={{ width: '24px' }}></i>
              {!authStore.isSidebarCollapsed && <span>登出系統</span>}
            </a>
          </div>
        </div>
      )
    }
  }
})