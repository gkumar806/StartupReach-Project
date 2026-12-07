import React, { useEffect, useState } from 'react'
import { apiRequest } from '../api'
import ImageUploader from './ImageUploader'

const SECTORS = ['AI / ML', 'SaaS', 'Fintech', 'Consumer']

export default function FounderDashboardPage({ user, tab = 'profile', liveTick = 0, onUserUpdated, onProfileSaved, onToast }) {
  const [form, setForm] = useState({
    name: user?.fullName || '',
    role: 'Co-founder & CEO',
    company: '',
    sector: 'AI / ML',
    location: 'Bengaluru',
    description: '',
    background: '',
    tags: '',
    website: '',
    linkedin: '',
    x: ''
  })
  const [inquiries, setInquiries] = useState([])
  const [replyOpenId, setReplyOpenId] = useState('')
  const [replyText, setReplyText] = useState({})
  const [sendingReplyId, setSendingReplyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      apiRequest('/api/founder-portal/profile'),
      apiRequest('/api/founder-portal/inquiries')
    ])
      .then(([profRes, inqRes]) => {
        if (profRes.profile) {
          const p = profRes.profile
          setForm({
            name: p.name || user?.fullName || '',
            role: p.role || 'Founder',
            company: p.company || '',
            sector: p.sector || 'AI / ML',
            location: p.location || 'Bengaluru',
            description: p.description || '',
            background: p.background || '',
            tags: Array.isArray(p.tags) ? p.tags.join(', ') : '',
            website: p.website || '',
            linkedin: p.socials?.LinkedIn || '',
            x: p.socials?.X || ''
          })
        }
        setInquiries(inqRes.inquiries || [])
      })
      .catch(err => onToast(err.message))
      .finally(() => setLoading(false))
  }, [user, liveTick, onToast])

  async function handleSaveProfile(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const data = await apiRequest('/api/founder-portal/profile', {
        method: 'PUT',
        body: JSON.stringify(form)
      })
      onProfileSaved(data.profile)
      onToast('Founder profile saved and published')
    } catch (err) {
      onToast(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleSendReply(e, inquiry) {
    e.preventDefault()
    const body = (replyText[inquiry.id] || '').trim()
    if (!body) return onToast('Write a reply message first.')
    setSendingReplyId(inquiry.id)
    try {
      const data = await apiRequest(`/api/founder-portal/inquiries/${inquiry.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ body })
      })
      setInquiries(prev =>
        prev.map(item => (item.id === inquiry.id ? { ...item, replies: data.replies || [] } : item))
      )
      setReplyText(prev => ({ ...prev, [inquiry.id]: '' }))
      setReplyOpenId('')
      onToast(data.message || 'Reply sent')
    } catch (err) {
      onToast(err.message)
    } finally {
      setSendingReplyId('')
    }
  }

  if (tab === 'inquiries') {
    return (
      <>
        <div className="page-heading">
          <div>
            <div className="eyebrow">FOUNDER PORTAL · INBOX</div>
            <h1>Incoming inquiries</h1>
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">
            <div>
              <h2>Outreach received <span className="count-pill">{inquiries.length}</span></h2>
              <p>Candidates who reached out to {form.company || user?.email}.</p>
            </div>
          </div>

          {loading ? (
            <div className="empty">Loading inquiries…</div>
          ) : inquiries.length ? (
            <div className="inbox-list">
              {inquiries.map(item => {
                const replies = item.replies || []
                const isOpen = replyOpenId === item.id
                return (
                  <div className="inbox-item" key={item.id}>
                    <div className="inbox-item-head">
                      <strong>{item.subject}</strong>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span className="status-chip">{replies.length ? 'Replied' : item.status}</span>
                        <button
                          type="button"
                          className="outline btn-sm"
                          onClick={() => {
                            if (!isOpen && (item.openCount || 0) === 0) {
                              apiRequest(`/api/founder-portal/inquiries/${item.id}/read`, { method: 'POST' })
                                .then(res => {
                                  if (res.inquiry) {
                                    setInquiries(prev =>
                                      prev.map(row =>
                                        row.id === item.id ? { ...row, openCount: res.inquiry.openCount, openedAt: res.inquiry.openedAt } : row
                                      )
                                    )
                                  }
                                })
                                .catch(() => {})
                            }
                            setReplyOpenId(isOpen ? '' : item.id)
                          }}
                        >
                          {isOpen ? 'Close' : '↩ Reply'}
                        </button>
                      </div>
                    </div>
                    <small style={{ color: 'var(--muted)' }}>
                      From: {item.senderName ? `${item.senderName} (${item.senderEmail})` : (item.senderEmail || item.from)} · To: {item.to}
                      {item.createdAt ? ` · ${new Date(item.createdAt).toLocaleString()}` : ''}
                    </small>
                    <pre>{item.body}</pre>

                    {replies.length > 0 && (
                      <div className="reply-thread">
                        {replies.map((reply, idx) => (
                          <div className="reply-item" key={reply._id || idx}>
                            <div className="reply-item-head">
                              <strong>↩ {reply.senderName}</strong>
                              <small>
                                To: {reply.toEmail}
                                {reply.createdAt ? ` · ${new Date(reply.createdAt).toLocaleString()}` : ''}
                              </small>
                            </div>
                            <p>{reply.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {isOpen && (
                      <form className="reply-form" onSubmit={e => handleSendReply(e, item)}>
                        <textarea
                          rows={3}
                          required
                          maxLength={10000}
                          value={replyText[item.id] || ''}
                          onChange={e => setReplyText(prev => ({ ...prev, [item.id]: e.target.value }))}
                          placeholder={`Reply to ${item.senderName || item.senderEmail || 'candidate'}…`}
                        />
                        <div className="reply-form-actions">
                          <small style={{ color: 'var(--muted)' }}>
                            {item.senderEmail ? `Sends to ${item.senderEmail}` : 'Delivered to client workspace'}
                          </small>
                          <button type="submit" className="primary btn-sm" disabled={sendingReplyId === item.id}>
                            {sendingReplyId === item.id ? 'Sending…' : 'Send reply →'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="empty">
              <div className="empty-icon">✉</div>
              <strong>No inquiries yet</strong>
              <p>Complete and publish your startup profile so clients can discover and contact you.</p>
            </div>
          )}
        </div>
      </>
    )
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">FOUNDER PORTAL · PROFILE</div>
          <h1>Your startup &amp; founder profile</h1>
          <p>Publish your startup details so people can discover and connect with you.</p>
        </div>
      </div>

      <form className="parser-facts" onSubmit={handleSaveProfile}>
        <div className="facts-heading">
          <div>
            <div className="parser-step">DIRECTORY LISTING</div>
            <h2>Public founder details</h2>
            <p>Visible in the Find founders directory.</p>
          </div>
          <span className="facts-badge confirmed">{form.company ? '✓ Published' : 'Draft'}</span>
        </div>

        <div style={{ marginTop: 18 }}>
          <ImageUploader
            user={user}
            label="Founder portrait"
            onUserUpdated={updatedUser => onUserUpdated?.(updatedUser)}
            onToast={onToast}
          />
        </div>

        <div className="facts-grid">
          <label>
            Founder name
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>
            Role / Title
            <input required value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} placeholder="e.g. Co-founder & CTO" />
          </label>
          <label>
            Company name
            <input required value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} placeholder="e.g. Acme AI" />
          </label>
          <label>
            Sector
            <select value={form.sector} onChange={e => setForm({ ...form, sector: e.target.value })}>
              {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Location
            <input required value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="e.g. Bengaluru" />
          </label>
          <label>
            Topic tags (comma separated)
            <input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} placeholder="e.g. AI, agents, enterprise" />
          </label>
          <label>
            Company website
            <input type="url" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder="https://yourstartup.com" />
          </label>
          <label>
            LinkedIn URL
            <input type="url" value={form.linkedin} onChange={e => setForm({ ...form, linkedin: e.target.value })} placeholder="https://linkedin.com/in/..." />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            What your startup builds
            <input required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Concise description of your product and customers" />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>
            Founder background &amp; story
            <textarea rows={3} required value={form.background} onChange={e => setForm({ ...form, background: e.target.value })} placeholder="Previous companies, education, or what led you to start this company" />
          </label>
        </div>

        <div className="facts-footer" style={{ justifyContent: 'flex-end' }}>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save & publish profile →'}
          </button>
        </div>
      </form>
    </>
  )
}
