import { Modal } from 'bootstrap'

export function showAlert(title, message) {
  // 動態建立 Modal 結構
  const modalId = 'dynamic-alert-modal'
  let modalEl = document.getElementById(modalId)
  
  if (!modalEl) {
    modalEl = document.createElement('div')
    modalEl.id = modalId
    modalEl.className = 'modal fade'
    modalEl.setAttribute('tabindex', '-1')
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="modalTitle"></h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <p id="modalMessage"></p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">確定</button>
          </div>
        </div>
      </div>
    `
    document.body.appendChild(modalEl)
  }

  document.getElementById('modalTitle').innerText = title
  document.getElementById('modalMessage').innerText = message
  
  const instance = new Modal(modalEl)
  instance.show()
}