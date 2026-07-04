<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { showAlert } from '../utils/modal'

const authStore = useAuthStore()

// 綁定所有要求欄位
const email = ref('')
const username = ref('')
const nickname = ref('')
const birthday = ref('')
const personalId = ref('')
const address = ref('')
const phone = ref('')
const factory = ref('')
const department = ref('')
const jobTitle = ref('')
const roleType = ref('')

onMounted(() => {
  const user = authStore.user
  if (user) {
    email.value = user.email // 不可修改
    const meta = user.user_metadata || {}
    username.value = meta.username || ''
    nickname.value = meta.nickname || ''
    birthday.value = meta.birthday || ''
    personalId.value = meta.personalId || ''
    address.value = meta.address || ''
    phone.value = meta.phone || ''
    factory.value = meta.factory || ''
    department.value = meta.department || ''
    jobTitle.value = meta.jobTitle || ''
    roleType.value = meta.roleType || ''
  }
})

const handleUpdateProfile = async () => {
  try {
    await authStore.updateProfile({
      username: username.value,
      nickname: nickname.value,
      birthday: birthday.value,
      personalId: personalId.value,
      address: address.value,
      phone: phone.value,
      factory: factory.value,
      department: department.value,
      jobTitle: jobTitle.value,
      roleType: roleType.value,
    })
    showAlert('成功', '個人訊息修改成功！')
  } catch (error) {
    showAlert('失敗', `修改失敗: ${error.message}`)
  }
}
</script>

<template>
  <div class="centered-container py-5">
    <div class="card p-4 shadow" style="width: 100%; max-width: 600px;">
      <h3 class="text-center mb-4 fw-bold">修改個人訊息</h3>
      <form @submit.prevent="handleUpdateProfile">
        <div class="row">
          <div class="col-md-6 mb-3">
            <label class="form-label">電子信箱 (不可修改)</label>
            <input :value="email" type="text" class="form-control bg-light" disabled />
          </div>
          <div class="col-md-6 mb-3">
            <label class="form-label">帳號</label>
            <input v-model="username" type="text" class="form-control" />
          </div>
          <div class="col-md-6 mb-3">
            <label class="form-label">暱稱</label>
            <input v-model="nickname" type="text" class="form-control" />
          </div>
          <div class="col-md-6 mb-3">
            <label class="form-label">生日</label>
            <input v-model="birthday" type="date" class="form-control" />
          </div>
          <div class="col-md-6 mb-3">
            <label class="form-label">ID (身分證/員編)</label>
            <input v-model="personalId" type="text" class="form-control" />
          </div>
          <div class="col-md-6 mb-3">
            <label class="form-label">手機</label>
            <input v-model="phone" type="text" class="form-control" />
          </div>
          <div class="col-md-4 mb-3">
            <label class="form-label">廠別</label>
            <input v-model="factory" type="text" class="form-control" />
          </div>
          <div class="col-md-4 mb-3">
            <label class="form-label">部門</label>
            <input v-model="department" type="text" class="form-control" />
          </div>
          <div class="col-md-4 mb-3">
            <label class="form-label">職稱</label>
            <input v-model="jobTitle" type="text" class="form-control" />
          </div>
          <div class="col-md-6 mb-3">
            <label class="form-label">身分別</label>
            <input v-model="roleType" type="text" class="form-control" />
          </div>
          <div class="col-md-12 mb-4">
            <label class="form-label">地址</label>
            <input v-model="address" type="text" class="form-control" />
          </div>
        </div>
        <button type="submit" class="btn btn-success w-100">儲存修改</button>
      </form>
    </div>
  </div>
</template>