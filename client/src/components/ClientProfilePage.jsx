import React, { useState } from 'react'
import { apiRequest } from '../api'
import { confirmToast } from '../confirmToast'
import ImageUploader from './ImageUploader'

function formatBytes(bytes) {
  if (!bytes) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function ClientProfilePage({
  user,
  profile,
  profileConfirmed,
  savedCount,
  draftCount,
  sentCount,
  resumes = [],
  onUserUpdated,
  onOpenResume,
  onEditBackground,
  onActivateResume,
  onDeleteResume,
  onToast
}) {
  const [fullName, setFullName] = useState(user?.fullName || '')
  const [savingName, setSavingName] = useState(false)
  const [busyResumeId, setBusyResumeId] = useState('')

  async function handleSaveAccount(e) {
    e.preventDefault()
    if (!fullName.trim() || fullName.trim().length < 2) {
      return onToast('Full name must be at least 2 characters.')
    }
    setSavingName(true)
    try {
      const data = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: fullName.trim() })
      })
      onUserUpdated(data.user)
      onToast('Profile details saved')
    } catch (err) {
      onToast(err.message)
    } finally {
      setSavingName(false)
    }
  }

  async function handleActivate(id) {
    setBusyResumeId(id)
    try {
      await onActivateResume(id)
    } finally {
      setBusyResumeId('')
    }
  }

  function handleDelete(id) {
    confirmToast({
      id: `delete-resume-${id}`,
      message: 'Delete this resume from your history?',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        setBusyResumeId(id)
        try {
          await onDeleteResume(id)
        } finally {
          setBusyResumeId('')
        }
      }
    })
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">ACCOUNT &amp; RESUMES</div>
          <h1>My profile</h1>
          <p>Manage your account photo, confirmed background, and stored resume history.</p>
        </div>
        <button type="button" className="primary" onClick={onOpenResume}>
          ↑ &nbsp; Upload new resume
        </button>
      </div>

      <div className="tracker-summary">
        <div><span>★</span><div><small>Saved founders</small><strong>{savedCount}</strong></div></div>
        <div><span>✎</span><div><small>Email drafts</small><strong>{draftCount}</strong></div></div>
        <div><span>✉</span><div><small>Emails sent</small><strong>{sentCount}</strong></div></div>
        <div><span>▤</span><div><small>Stored resumes</small><strong>{resumes.length}</strong></div></div>
      </div>

      <div className="parser-layout">
        <section className="parser-upload">
          <div className="parser-section-top">
            <div>
              <div className="parser-step">ACCOUNT DETAILS</div>
              <h2>Profile &amp; photo</h2>
              <p>Update your display name and profile image.</p>
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <ImageUploader
              user={user}
              label="Client profile photo"
              onUserUpdated={onUserUpdated}
              onToast={onToast}
            />
          </div>

          <form className="track-form" style={{ marginTop: 16 }} onSubmit={handleSaveAccount}>
            <label>
              Account name
              <input
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={e => setFullName(e.target.value)}
              />
            </label>
            <label>
              Email address
              <input value={user?.email || ''} disabled style={{ opacity: 0.75 }} />
            </label>
            <div className="modal-actions">
              <button type="submit" className="primary" disabled={savingName}>
                {savingName ? 'Saving…' : 'Save account'}
              </button>
            </div>
          </form>
        </section>

        <section className="parser-facts">
          <div className="facts-heading">
            <div>
              <div className="parser-step">BACKGROUND SNAPSHOT</div>
              <h2>Confirmed profile</h2>
              <p>Facts used for matching founders and drafting introductions.</p>
            </div>
            <span className={`facts-badge ${profileConfirmed ? 'confirmed' : 'needs-review'}`}>
              {profileConfirmed ? '✓ Confirmed' : 'Needs review'}
            </span>
          </div>

          <div className="profile-summary-grid">
            <div><small>Headline</small><strong>{profile.headline || 'Not set yet'}</strong></div>
            <div><small>Education</small><strong>{profile.education || 'Not set yet'}</strong></div>
            <div><small>Experience</small><strong>{profile.experience || 'Not set yet'}</strong></div>
            <div><small>Skills</small><strong>{profile.skills || 'Not set yet'}</strong></div>
            <div><small>Projects</small><strong>{profile.projects || 'Not set yet'}</strong></div>
            <div><small>Goal</small><strong>{profile.goal || 'Not set yet'}</strong></div>
          </div>

          <div className="facts-footer" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="outline" onClick={onEditBackground}>
              ✎ &nbsp; Edit background details →
            </button>
          </div>
        </section>
      </div>

      <section className="panel" style={{ marginTop: 18 }}>
        <div className="panel-title">
          <div>
            <h2>Resume store &amp; history <span className="count-pill">{resumes.length}</span></h2>
            <p>Every PDF or DOCX you upload is stored securely so you can download or restore any version.</p>
          </div>
          <button type="button" className="outline btn-sm" onClick={onOpenResume}>
            ↑ Upload resume
          </button>
        </div>

        {resumes.length ? (
          <div className="resume-list">
            {resumes.map(item => (
              <div className="resume-row" key={item.id}>
                <div className="resume-info">
                  <div className="resume-icon">▤</div>
                  <div>
                    <strong>{item.originalFilename}</strong>
                    <small>
                      {formatBytes(item.fileSizeBytes)} · Uploaded{' '}
                      {item.uploadedAt ? new Date(item.uploadedAt).toLocaleString() : ''}
                    </small>
                  </div>
                </div>
                <div className="resume-actions">
                  {item.isActive && <span className="status-chip">Active</span>}
                  <a
                    className="outline btn-sm"
                    href={`/api/resumes/${item.id}/download`}
                    style={{ textDecoration: 'none' }}
                  >
                    ↓ Download
                  </a>
                  {!item.isActive && (
                    <button
                      type="button"
                      className="outline btn-sm"
                      disabled={busyResumeId === item.id}
                      onClick={() => handleActivate(item.id)}
                    >
                      Use version
                    </button>
                  )}
                  <button
                    type="button"
                    className="text-button"
                    disabled={busyResumeId === item.id}
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">
            <div className="empty-icon">▤</div>
            <strong>No resumes stored yet</strong>
            <p>Upload a PDF or DOCX resume to extract your facts and save version history.</p>
            <button type="button" className="primary" onClick={onOpenResume}>
              ↑ Upload your first resume
            </button>
          </div>
        )}
      </section>
    </>
  )
}
