import React, { useState } from 'react'
import { apiRequest } from '../api'

export default function AuthModal({
  initialMode = 'login',
  initialRole = 'client',
  onSuccess,
  onClose,
  onToast
}) {
  const [role, setRole] = useState(initialRole)
  const [mode, setMode] = useState(initialMode)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login'
      const payload =
        mode === 'register'
          ? { fullName, email, password, role }
          : { email, password, role }
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      onSuccess(data.user)
    } catch (err) {
      onToast(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" style={{ padding: 28 }}>
        <div className="modal-head">
          <div>
            <div className="eyebrow">STARTUPREACH ACCOUNT</div>
            <h2>{mode === 'register' ? 'Create your account' : 'Sign in'}</h2>
            <p>Choose your account type and sign in with your email and password.</p>
          </div>
          <button type="button" className="close" onClick={onClose}>✕</button>
        </div>

        <div className="role-selector" role="group" aria-label="Account type">
          <button
            type="button"
            className={role === 'client' ? 'active' : ''}
            onClick={() => setRole('client')}
          >
            <strong>Client</strong>
            <small>Discover &amp; reach out to founders</small>
          </button>
          <button
            type="button"
            className={role === 'founder' ? 'active' : ''}
            onClick={() => setRole('founder')}
          >
            <strong>Founder</strong>
            <small>Publish startup &amp; receive outreach</small>
          </button>
        </div>

        <div className="view-toggle" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
            Sign in
          </button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
            Create account
          </button>
        </div>

        <form className="track-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label>
              Full name
              <input
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder={role === 'founder' ? 'e.g. Maitreya Wagh' : 'e.g. Abhishek Kumar'}
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder={role === 'founder' ? 'founder@startup.in' : 'you@example.com'}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary" disabled={submitting}>
              {submitting
                ? 'Please wait…'
                : mode === 'register'
                  ? `Create ${role} account →`
                  : `Sign in as ${role} →`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
