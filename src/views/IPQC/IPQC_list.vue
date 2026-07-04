<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { supabase } from '@/utils/supabase'
import { useAuthStore } from '@/stores/auth'
import { showAlert } from '@/utils/modal'
import { Modal } from 'bootstrap'
import * as XLSX from 'xlsx' // 請確保執行過 npm install xlsx

const authStore = useAuthStore()

// ==========================================
// 1. 全域與分頁、關鍵字狀態
// ==========================================
const ipqcList = ref([])
const searchKeyword = ref('')
const currentPage = ref(1)
const itemsPerPage = 10
const totalItems = ref(0)
const isLoading = ref(false)

// ==========================================
// 2. 下拉選單與自動補全緩存資料
// ==========================================
const operatorOptions = ref([])     // 所有操作員
const qcOperatorOptions = ref([])   // 僅品管課巡檢員
const defectOptions = ref([])       // 不良分類

// 工單自動補全相關
const orderSearchInput = ref('')
const filteredOrders = ref([])
const showOrderSuggestions = ref(false)

// ==========================================
// 3. 多重子模組 Modal 控制與資料
// ==========================================
const currentModalType = ref('') // 'ipqc' | 'defect' | 'order' | 'operator' | 'spec'
const isEditMode = ref(false)

// 各表單主體資料
const ipqcForm = ref({
    id: null, date: '', time: '', order_number: '', product_number: '',
    product_name: '', spec: '', quantity: 0, defect_type: '',
    operator: '', inspector: '', defect_status: '', action_taken: '', remarks: ''
})

// 子維護視窗的資料清單與表單
const subList = ref([])
const subSearch = ref('')
const subPage = ref(1)
const subTotal = ref(0)
const subForm = ref({}) // 動態根據當前子模組調整

// ==========================================
// 【新增】分頁頁碼限制最多 3 個的計算屬性
// ==========================================
// 主頁面總頁數
const totalPages = computed(() => Math.ceil((totalItems.value || 0) / itemsPerPage) || 1)

// 主頁面可見頁碼 (最多 3 個)
const visiblePages = computed(() => {
    const total = totalPages.value
    const current = currentPage.value
    const maxVisible = 3

    if (total <= maxVisible) {
        return Array.from({ length: total }, (_, i) => i + 1)
    }

    let start = current - 1
    if (current === 1) {
        start = 1
    } else if (current === total) {
        start = total - maxVisible + 1
    }
    return Array.from({ length: maxVisible }, (_, i) => start + i)
})

// 子頁面總頁數
const totalSubPages = computed(() => Math.ceil((subTotal.value || 0) / 5) || 1)

// 子頁面可見頁碼 (最多 3 個)
const visibleSubPages = computed(() => {
    const total = totalSubPages.value
    const current = subPage.value
    const maxVisible = 3

    if (total <= maxVisible) {
        return Array.from({ length: total }, (_, i) => i + 1)
    }

    let start = current - 1
    if (current === 1) {
        start = 1
    } else if (current === total) {
        start = total - maxVisible + 1
    }
    return Array.from({ length: maxVisible }, (_, i) => start + i)
})

// ==========================================
// 4. 文字長度截斷工具
// ==========================================
const truncateText = (text) => {
    if (!text) return ''
    return text.length > 10 ? text.substring(0, 10) + '...' : text
}

// ==========================================
// 5. 資料載入核心邏輯 (IPQC 主資料)
// ==========================================
const fetchIPQCList = async () => {
    isLoading.value = true
    try {
        let query = supabase
            .from('ipqc_list')
            .select('*', { count: 'exact' })
            .order('date', { ascending: false })
            .order('time', { ascending: false })

        if (searchKeyword.value) {
            query = query.or(`order_number.ilike.%${searchKeyword.value}%,product_number.ilike.%${searchKeyword.value}%,product_name.ilike.%${searchKeyword.value}%,inspector.ilike.%${searchKeyword.value}%`)
        }

        const from = (currentPage.value - 1) * itemsPerPage
        const to = from + itemsPerPage - 1
        query = query.range(from, to)

        const { data, count, error } = await query
        if (error) throw error

        ipqcList.value = data
        totalItems.value = count || 0
    } catch (e) {
        showAlert('錯誤', '載入檢驗紀錄失敗: ' + e.message)
    } finally {
        isLoading.value = false
    }
}

const fetchReferences = async () => {
    const { data: ops } = await supabase.from('operator_list').select('*')
    if (ops) {
        operatorOptions.value = ops
        qcOperatorOptions.value = ops.filter(o => o.department === '正義廠品管課')
    }
    const { data: defs } = await supabase.from('defect_list').select('*')
    if (defs) defectOptions.value = defs
}

onMounted(() => {
    fetchIPQCList()
    fetchReferences()
})

watch(searchKeyword, () => { currentPage.value = 1; fetchIPQCList() })
watch(currentPage, () => { fetchIPQCList() })

// ==========================================
// 6. Excel 匯入/匯出功能
// ==========================================
const exportToExcel = (tableName, dataList) => {
    const worksheet = XLSX.utils.json_to_sheet(dataList)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data")
    XLSX.writeFile(workbook, `${tableName}_export_${new Date().toLocaleDateString()}.xlsx`)
}

const handleImportExcel = (event, tableName, callback) => {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (e) => {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)

        const { error } = await supabase.from(tableName).insert(jsonData)
        if (error) showAlert('匯入失敗', error.message)
        else {
            showAlert('成功', '資料匯入成功！')
            callback()
        }
    }
    reader.readAsArrayBuffer(file)
}

// ==========================================
// 7. 工單逐字補全及自動關聯帶入
// ==========================================
const handleOrderInput = async () => {
    if (!orderSearchInput.value) {
        filteredOrders.value = []
        showOrderSuggestions.value = false
        return
    }
    const { data } = await supabase
        .from('order_list')
        .select('*')
        .ilike('order_number', `%${orderSearchInput.value}%`)
        .limit(5)

    filteredOrders.value = data || []
    showOrderSuggestions.value = true
}

const selectOrder = async (order) => {
    ipqcForm.value.order_number = order.order_number
    ipqcForm.value.product_number = order.product_number
    ipqcForm.value.product_name = order.product_name
    ipqcForm.value.quantity = order.quantity

    orderSearchInput.value = order.order_number
    showOrderSuggestions.value = false

    const { data: specData } = await supabase
        .from('spec_list')
        .select('*')
        .eq('product_number', order.product_number)
        .single()

    if (specData) {
        ipqcForm.value.spec = specData.spec
        ipqcForm.value.drawing_version = specData.version
    } else {
        ipqcForm.value.spec = ''
        ipqcForm.value.drawing_version = ''
    }
}

// ==========================================
// 8. 主模組表單 CRUD 操作
// ==========================================
const openIPQCModal = (item = null) => {
    isEditMode.value = !!item
    if (item) {
        ipqcForm.value = { ...item }
        orderSearchInput.value = item.order_number
    } else {
        const now = new Date()
        ipqcForm.value = {
            id: null,
            date: now.toISOString().split('T')[0],
            time: now.toTimeString().split(' ')[0].substring(0, 5),
            order_number: '', product_number: '', product_name: '', spec: '', quantity: 0,
            defect_type: '', operator: '', defect_status: '', action_taken: '', remarks: '',
            inspector: authStore.user?.user_metadata?.nickname || '品管員'
        }
        orderSearchInput.value = ''
    }
    const modal = new Modal(document.getElementById('ipqcModal'))
    modal.show()
}

const saveIPQC = async () => {
    try {
        if (isEditMode.value) {
            const { error } = await supabase.from('ipqc_list').update(ipqcForm.value).eq('id', ipqcForm.value.id)
            if (error) throw error
        } else {
            const { error } = await supabase.from('ipqc_list').insert([ipqcForm.value])
            if (error) throw error
        }
        Modal.getInstance(document.getElementById('ipqcModal')).hide()
        showAlert('成功', '資料儲存成功')
        fetchIPQCList()
    } catch (e) { showAlert('錯誤', e.message) }
}

const deleteIPQC = async (id) => {
    if (confirm('您確定要刪除這筆巡檢記錄嗎？（刪除後無法復原）')) {
        const { error } = await supabase.from('ipqc_list').delete().eq('id', id)
        if (error) showAlert('錯誤', error.message)
        else { showAlert('成功', '記錄已刪除'); fetchIPQCList() }
    }
}

// ==========================================
// 9. 子彈窗維護系統 (通用化子資料庫控制)
// ==========================================
const openSubModal = (type) => {
    currentModalType.value = type
    subSearch.value = ''
    subPage.value = 1
    resetSubForm()
    fetchSubList()
    const modal = new Modal(document.getElementById('subCrudModal'))
    modal.show()
}

const resetSubForm = () => {
    if (currentModalType.value === 'defect') subForm.value = { id: null, defect_type: '', description: '' }
    if (currentModalType.value === 'order') subForm.value = { id: null, order_number: '', product_number: '', product_name: '', quantity: 0 }
    if (currentModalType.value === 'operator') subForm.value = { id: null, name: '', department: '', title: '' }
    if (currentModalType.value === 'spec') subForm.value = { id: null, product_number: '', spec: '', version: '' }
}

const fetchSubList = async () => {
    const tableMap = { defect: 'defect_list', order: 'order_list', operator: 'operator_list', spec: 'spec_list' }
    const table = tableMap[currentModalType.value]

    let query = supabase.from(table).select('*', { count: 'exact' })

    if (subSearch.value) {
        if (currentModalType.value === 'defect') query = query.ilike('defect_type', `%${subSearch.value}%`)
        if (currentModalType.value === 'order') query = query.ilike('order_number', `%${subSearch.value}%`)
        if (currentModalType.value === 'operator') query = query.ilike('name', `%${subSearch.value}%`)
        if (currentModalType.value === 'spec') query = query.ilike('product_number', `%${subSearch.value}%`)
    }

    const from = (subPage.value - 1) * 5
    const to = from + 4
    query = query.range(from, to)

    const { data, count } = await query
    subList.value = data || []
    subTotal.value = count || 0
}

const saveSubRecord = async () => {
    const tableMap = { defect: 'defect_list', order: 'order_list', operator: 'operator_list', spec: 'spec_list' }
    const table = tableMap[currentModalType.value]

    if (subForm.value.id) {
        await supabase.from(table).update(subForm.value).eq('id', subForm.value.id)
    } else {
        await supabase.from(table).insert([subForm.value])
    }
    resetSubForm()
    fetchSubList()
    fetchReferences()
}

const deleteSubRecord = async (id) => {
    if (confirm('您確定要刪除此配置基礎資料嗎？')) {
        const tableMap = { defect: 'defect_list', order: 'order_list', operator: 'operator_list', spec: 'spec_list' }
        await supabase.from(tableMap[currentModalType.value]).delete().eq('id', id)
        fetchSubList()
        fetchReferences()
    }
}

const editSubRecord = (item) => { subForm.value = { ...item } }
watch(subSearch, () => { subPage.value = 1; fetchSubList() })
watch(subPage, () => { fetchSubList() })
</script>

<template>
    <div class="centered-container p-4">
        <div class="card p-4 shadow-sm bg-white" style="width: 100%; max-width: 1300px; border-radius: 12px;">

            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div class="d-flex align-items-center" style="max-width: 400px; width: 100%;">
                    <div class="input-group">
                        <span class="input-group-text bg-white"><i class="bi bi-search text-muted"></i></span>
                        <input v-model="searchKeyword" type="text" class="form-control"
                            placeholder="輸入關鍵字搜尋 (工單/品號/品名/巡檢員)" />
                    </div>
                </div>

                <div class="d-flex align-items-center gap-2">
                    <button class="btn btn-primary d-flex align-items-center" @click="openIPQCModal()">
                        <i class="bi bi-plus-lg me-1"></i>新增紀錄
                    </button>
                    <button class="btn btn-outline-success d-flex align-items-center"
                        @click="exportToExcel('ipqc_list', ipqcList)">
                        <i class="bi bi-file-earmark-excel me-1"></i>匯出備份
                    </button>
                    <label class="btn btn-outline-warning d-flex align-items-center mb-0 cursor-pointer">
                        <i class="bi bi-file-earmark-arrow-up me-1"></i>匯入資料
                        <input type="file" accept=".xlsx, .xls" class="d-none"
                            @change="handleImportExcel($event, 'ipqc_list', fetchIPQCList)" />
                    </label>
                </div>
            </div>

            <div class="table-responsive rounded border mb-3">
                <table class="table table-hover align-middle mb-0 text-nowrap">
                    <thead class="table-light">
                        <tr>
                            <th>日期</th>
                            <th>工單號碼</th>
                            <th>品號 / 品名 / 規格</th>
                            <th>數量</th>
                            <th>不良分類</th>
                            <th>不良狀態</th>
                            <th>處置措施</th>
                            <th>巡檢員</th>
                            <th>備註</th>
                            <th class="text-center">操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="item in ipqcList" :key="item.id">
                            <td>
                                <div class="fw-bold text-dark">{{ item.date }}</div>
                                <small class="text-muted">{{ item.time }}</small>
                            </td>
                            <td><span class="badge bg-secondary-subtle text-secondary border fs-6">{{ item.order_number }}</span></td>
                            <td>
                                <div class="fw-bold text-primary">{{ item.product_number }}</div>
                                <div class="text-dark small">{{ item.product_name }}</div>
                                <div class="text-muted xsmall font-monospace">{{ item.spec || '---' }}</div>
                            </td>
                            <td>{{ item.quantity }}</td>
                            <td><span class="badge bg-danger-subtle text-danger">{{ item.defect_type }}</span></td>

                            <td :title="item.defect_status?.length > 10 ? item.defect_status : null">
                                {{ truncateText(item.defect_status) }}
                            </td>
                            <td :title="item.action_taken?.length > 10 ? item.action_taken : null">
                                {{ truncateText(item.action_taken) }}
                            </td>
                            <td><i class="bi bi-person-circle me-1 text-muted"></i>{{ item.inspector }}</td>
                            <td :title="item.remarks?.length > 10 ? item.remarks : null">
                                {{ truncateText(item.remarks) }}
                            </td>

                            <td class="text-center">
                                <button class="btn btn-sm btn-outline-secondary me-1" @click="openIPQCModal(item)"><i
                                        class="bi bi-pencil"></i></button>
                                <button class="btn btn-sm btn-outline-danger" @click="deleteIPQC(item.id)"><i
                                        class="bi bi-trash"></i></button>
                            </td>
                        </tr>
                        <tr v-if="ipqcList.length === 0">
                            <td colspan="10" class="text-center py-4 text-muted">目前查無任何工序巡檢紀錄。</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="d-flex justify-content-between align-items-center">
                <span class="text-muted small">總筆數：{{ totalItems || 0 }} 筆</span>
                <nav v-if="totalPages > 1">
                    <ul class="pagination pagination-sm mb-0">
                        <li class="page-item" :class="{ disabled: currentPage === 1 }">
                            <a class="page-link" href="#" @click.prevent="currentPage--">上一頁</a>
                        </li>
                        
                        <li class="page-item" 
                            :class="{ active: currentPage === page }" 
                            v-for="page in visiblePages" 
                            :key="page">
                            <a class="page-link" href="#" @click.prevent="currentPage = page">{{ page }}</a>
                        </li>
                        
                        <li class="page-item" :class="{ disabled: currentPage === totalPages }">
                            <a class="page-link" href="#" @click.prevent="currentPage++">下一頁</a>
                        </li>
                    </ul>
                </nav>
            </div>

        </div>
    </div>

    <div class="modal fade" id="ipqcModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header bg-light">
                    <h5 class="modal-title fw-bold">{{ isEditMode ? '編輯巡檢檢驗紀錄' : '新增巡檢檢驗紀錄' }}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <form @submit.prevent="saveIPQC">
                        <div class="row g-3">
                            <div class="col-md-6">
                                <label class="form-label">日期</label>
                                <input v-model="ipqcForm.date" type="date" class="form-control" required />
                            </div>
                            <div class="col-md-6">
                                <label class="form-label">時間</label>
                                <input v-model="ipqcForm.time" type="time" class="form-control" required />
                            </div>

                            <div class="col-md-6 position-relative">
                                <label class="form-label d-flex justify-content-between">
                                    <span>工單號碼</span>
                                    <a href="#" @click.prevent="openSubModal('order')"><i
                                            class="bi bi-plus-circle-fill"></i> 配置</a>
                                </label>
                                <input v-model="orderSearchInput" type="text" class="form-control"
                                    placeholder="輸入工單以自動補全..." @input="handleOrderInput" required />
                                <ul class="list-group position-absolute w-100 left-0 shadow-lg mt-1 json-autocomplete-box"
                                    v-if="showOrderSuggestions && filteredOrders?.length > 0">
                                    <li class="list-group-item list-group-item-action cursor-pointer"
                                        v-for="order in filteredOrders" :key="order.id" @click="selectOrder(order)">
                                        <strong>{{ order?.order_number }}</strong>
                                        <small class="text-muted" v-if="order?.product_name">({{ order.product_name }})</small>
                                    </li>
                                </ul>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label">品號 (自動帶入)</label>
                                <input v-model="ipqcForm.product_number" type="text" class="form-control bg-light"
                                    readonly />
                            </div>
                            <div class="col-md-6">
                                <label class="form-label">品名 (自動帶入)</label>
                                <input v-model="ipqcForm.product_name" type="text" class="form-control bg-light"
                                    readonly />
                            </div>
                            <div class="col-md-3">
                                <label class="form-label d-flex justify-content-between">
                                    <span>規格 (自動)</span>
                                    <a href="#" @click.prevent="openSubModal('spec')"><i
                                            class="bi bi-plus-circle-fill"></i> 配置</a>
                                </label>
                                <input v-model="ipqcForm.spec" type="text" class="form-control bg-light" readonly />
                            </div>
                            <div class="col-md-3">
                                <label class="form-label">生產數量 (自動)</label>
                                <input v-model="ipqcForm.quantity" type="number" class="form-control bg-light"
                                    readonly />
                            </div>

                            <div class="col-md-6">
                                <label class="form-label d-flex justify-content-between">
                                    <span>不良分類</span>
                                    <a href="#" @click.prevent="openSubModal('defect')"><i
                                            class="bi bi-plus-circle-fill"></i> 配置</a>
                                </label>
                                <select v-model="ipqcForm.defect_type" class="form-select" required>
                                    <option value="">-- 請選擇不良類別 --</option>
                                    <option v-for="d in defectOptions" :key="d.id" :value="d.defect_type">{{
                                        d.defect_type }}</option>
                                </select>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label d-flex justify-content-between">
                                    <span>生產現場操作員</span>
                                    <a href="#" @click.prevent="openSubModal('operator')"><i
                                            class="bi bi-plus-circle-fill"></i> 配置</a>
                                </label>
                                <select v-model="ipqcForm.operator" class="form-select" required>
                                    <option value="">-- 請選擇生產操作員 --</option>
                                    <option v-for="o in operatorOptions" :key="o.id" :value="o.name">{{ o.name }} ({{
                                        o.department }})</option>
                                </select>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label">巡檢品管員</label>
                                <select v-model="ipqcForm.inspector" class="form-select" required>
                                    <option v-for="q in qcOperatorOptions" :key="q.id" :value="q.name">{{ q.name }}
                                    </option>
                                </select>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label">不良實況狀態描述</label>
                                <input v-model="ipqcForm.defect_status" type="text" class="form-control"
                                    placeholder="請輸入實況說明" />
                            </div>
                            <div class="col-md-6">
                                <label class="form-label">品質處置措施</label>
                                <input v-model="ipqcForm.action_taken" type="text" class="form-control"
                                    placeholder="填寫處置方針" />
                            </div>
                            <div class="col-md-6">
                                <label class="form-label">備註</label>
                                <input v-model="ipqcForm.remarks" type="text" class="form-control" />
                            </div>
                        </div>
                        <div class="text-end mt-4">
                            <button type="button" class="btn btn-secondary me-2" data-bs-dismiss="modal">取消</button>
                            <button type="submit" class="btn btn-primary">儲存資料</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>

    <div class="modal fade" id="subCrudModal" tabindex="-1" aria-hidden="true" style="z-index: 1060;">
        <div class="modal-dialog modal-lg modal-dialog-centered">
            <div class="modal-content border border-secondary shadow-lg">
                <div class="modal-header bg-dark text-white">
                    <h5 class="modal-title">核心配置變更：{{ currentModalType.toUpperCase() }} 數據源清單</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">

                    <div class="d-flex justify-content-between mb-3 gap-2">
                        <input v-model="subSearch" type="text" class="form-control form-control-sm w-50"
                            placeholder="查找快速關鍵字..." />
                        <div class="d-flex gap-1">
                            <button class="btn btn-xs btn-outline-success"
                                @click="exportToExcel(`${currentModalType}_list`, subList)"><i
                                    class="bi bi-download"></i></button>
                            <label class="btn btn-xs btn-outline-warning mb-0 cursor-pointer">
                                <i class="bi bi-upload"></i>
                                <input type="file" accept=".xlsx, .xls" class="d-none"
                                    @change="handleImportExcel($event, `${currentModalType}_list`, fetchSubList)" />
                            </label>
                        </div>
                    </div>

                    <div class="row">
                        <div class="col-md-4 border-end">
                            <h6 class="fw-bold mb-3">編輯項目內容</h6>

                            <div v-if="currentModalType === 'defect'">
                                <div class="mb-2"><input v-model="subForm.defect_type"
                                        class="form-control form-control-sm" placeholder="不良代碼/名稱" /></div>
                                <div class="mb-2"><input v-model="subForm.description"
                                        class="form-control form-control-sm" placeholder="細項詳情" /></div>
                            </div>

                            <div v-if="currentModalType === 'order'">
                                <div class="mb-2"><input v-model="subForm.order_number"
                                        class="form-control form-control-sm" placeholder="工單號碼" /></div>
                                <div class="mb-2"><input v-model="subForm.product_number"
                                        class="form-control form-control-sm" placeholder="品號" /></div>
                                <div class="mb-2"><input v-model="subForm.product_name"
                                        class="form-control form-control-sm" placeholder="品名" /></div>
                                <div class="mb-2"><input v-model="subForm.quantity" type="number"
                                        class="form-control form-control-sm" placeholder="生產數" /></div>
                            </div>

                            <div v-if="currentModalType === 'operator'">
                                <div class="mb-2"><input v-model="subForm.name" class="form-control form-control-sm"
                                        placeholder="同仁姓名" /></div>
                                <div class="mb-2"><input v-model="subForm.department"
                                        class="form-control form-control-sm" placeholder="所屬部門 (例:正義廠品管課)" /></div>
                                <div class="mb-2"><input v-model="subForm.title" class="form-control form-control-sm"
                                        placeholder="職稱" /></div>
                            </div>

                            <div v-if="currentModalType === 'spec'">
                                <div class="mb-2"><input v-model="subForm.product_number"
                                        class="form-control form-control-sm" placeholder="關聯品號" /></div>
                                <div class="mb-2"><input v-model="subForm.spec" class="form-control form-control-sm"
                                        placeholder="工程藍圖規格" /></div>
                                <div class="mb-2"><input v-model="subForm.version" class="form-control form-control-sm"
                                        placeholder="圖面版號" /></div>
                            </div>

                            <button class="btn btn-dark btn-sm w-100 mt-2" @click="saveSubRecord">儲存變更</button>
                            <button class="btn btn-link btn-sm text-muted w-100 mt-1"
                                @click="resetSubForm">清空新建</button>
                        </div>

                        <div class="col-md-8">
                            <table class="table table-sm table-bordered xsmall-table align-middle">
                                <thead class="table-secondary">
                                    <tr v-if="currentModalType === 'defect'">
                                        <th>不良分類名稱</th>
                                        <th>操作</th>
                                    </tr>
                                    <tr v-if="currentModalType === 'order'">
                                        <th>工單</th>
                                        <th>品號/名稱</th>
                                        <th>操作</th>
                                    </tr>
                                    <tr v-if="currentModalType === 'operator'">
                                        <th>姓名</th>
                                        <th>單位</th>
                                        <th>操作</th>
                                    </tr>
                                    <tr v-if="currentModalType === 'spec'">
                                        <th>品號</th>
                                        <th>規格/版本</th>
                                        <th>操作</th>
                                    </tr>
                                </thead>
                                <tbody v-if="subList && subList.length > 0">
                                    <tr v-for="sub in subList" :key="sub.id">

                                        <td v-if="currentModalType === 'defect'">{{ sub?.defect_type }}</td>

                                        <td v-if="currentModalType === 'order'">
                                            <div>{{ sub?.order_number }}</div>
                                            <small class="text-muted">{{ sub?.product_name || '' }}</small>
                                        </td>

                                        <td v-if="currentModalType === 'operator'">
                                            {{ sub?.name }} <span v-if="sub?.department">({{ sub.department }})</span>
                                        </td>

                                        <td v-if="currentModalType === 'spec'">
                                            <div>{{ sub?.product_number }}</div>
                                            <small class="text-muted">
                                                {{ sub?.spec || '' }}
                                                <span v-if="sub?.version">[v{{ sub.version }}]</span>
                                            </small>
                                        </td>

                                        <td>
                                            <button class="btn btn-xs btn-link p-0 me-1" @click="editSubRecord(sub)"><i
                                                    class="bi bi-pencil-square"></i></button>
                                            <button class="btn btn-xs btn-link text-danger p-0"
                                                @click="deleteSubRecord(sub.id)"><i
                                                    class="bi bi-trash-fill"></i></button>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>

                            <div class="d-flex justify-content-end" v-if="totalSubPages > 1">
                                <nav>
                                    <ul class="pagination pagination-xs mb-0">
                                        <li class="page-item" :class="{ disabled: subPage === 1 }">
                                            <a class="page-link" href="#" @click.prevent="subPage--">«</a>
                                        </li>
                                        
                                        <li class="page-item" 
                                            :class="{ active: subPage === p }" 
                                            v-for="p in visibleSubPages" 
                                            :key="p">
                                            <a class="page-link" href="#" @click.prevent="subPage = p">{{ p }}</a>
                                        </li>
                                        
                                        <li class="page-item" :class="{ disabled: subPage === totalSubPages }">
                                            <a class="page-link" href="#" @click.prevent="subPage++">»</a>
                                        </li>
                                    </ul>
                                </nav>
                            </div>

                        </div>
                    </div>

                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.json-autocomplete-box {
    z-index: 2000;
    max-height: 200px;
    overflow-y: auto;
}

.cursor-pointer {
    cursor: pointer;
}

.xsmall {
    font-size: 0.75rem;
}

.xsmall-table {
    font-size: 0.8rem;
}

.btn-xs {
    padding: 0.25rem 0.4rem;
    font-size: 0.75rem;
}

.pagination-xs .page-link {
    padding: 0.2rem 0.4rem;
    font-size: 0.7rem;
}
</style>