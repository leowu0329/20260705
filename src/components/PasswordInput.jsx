import { ref, defineComponent } from 'vue'

export default defineComponent({
  name: 'PasswordInput',
  props: {
    modelValue: String,
    placeholder: { type: String, default: '請輸入密碼' }
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const isVisible = ref(false)

    const toggleVisibility = () => {
      isVisible.value = !isVisible.value
    }

    return () => (
      <div class="input-group mb-3">
        <input
          type={isVisible.value ? 'text' : 'password'}
          class="form-control"
          placeholder={props.placeholder}
          value={props.modelValue}
          onInput={(e) => emit('update:modelValue', e.target.value)}
          required
        />
        <button class="btn btn-outline-secondary" type="button" onClick={toggleVisibility}>
          <i class={isVisible.value ? 'bi bi-eye-slash' : 'bi bi-eye'}></i>
          {isVisible.value ? '隱藏' : '顯示'}
        </button>
      </div>
    )
  }
})