import React, { useState } from 'react'
import { apiRequest, initials } from '../api'

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.readAsDataURL(file)
  })
}

export default function ImageUploader({ user, label = 'Profile photo', onUserUpdated, onToast }) {
  const [uploading, setUploading] = useState(false)

  async function handleFileChange(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      return onToast('Please choose a PNG, JPG, or WebP image.')
    }
    if (file.size > 1.5 * 1024 * 1024) {
      return onToast('Image must be under 1.5 MB.')
    }

    setUploading(true)
    try {
      const avatarDataUrl = await readFileAsDataUrl(file)
      const data = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ avatarDataUrl })
      })
      onUserUpdated(data.user)
      onToast(`${label} updated`)
    } catch (err) {
      onToast(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleRemove() {
    setUploading(true)
    try {
      const data = await apiRequest('/api/auth/avatar', { method: 'DELETE' })
      onUserUpdated(data.user)
      onToast(`${label} removed`)
    } catch (err) {
      onToast(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="avatar-upload-box">
      <div className="avatar-preview">
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.fullName} />
        ) : (
          initials(user?.fullName || 'U')
        )}
      </div>
      <div className="avatar-upload-meta">
        <strong>{label}</strong>
        <small>PNG, JPG, or WebP · Max 1.5 MB</small>
        <div className="avatar-upload-actions">
          <label className="outline btn-sm" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
            {uploading ? 'Saving…' : (user?.avatarUrl ? 'Change photo' : 'Upload photo')}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              disabled={uploading}
              onChange={handleFileChange}
            />
          </label>
          {user?.avatarUrl && (
            <button type="button" className="text-button" disabled={uploading} onClick={handleRemove}>
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
