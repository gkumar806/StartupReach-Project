import React from 'react'
import { toast } from 'react-toastify'

export function confirmToast({
  id,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm
}) {
  const toastId = id || `confirm-${message}`
  toast.dismiss(toastId)

  toast(
    ({ closeToast }) => (
      <div className="confirm-toast">
        <p>{message}</p>
        <div className="confirm-toast-actions">
          <button type="button" className="outline btn-sm" onClick={closeToast}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`${danger ? 'danger-btn' : 'primary'} btn-sm`}
            onClick={() => {
              closeToast()
              onConfirm?.()
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    ),
    {
      toastId,
      position: 'top-center',
      autoClose: false,
      closeOnClick: false,
      draggable: false,
      closeButton: false
    }
  )
}
