import React, { useState } from 'react'
import Avatar from './Avatar'
import { TONES, apiRequest, matchTopicReason, wordCount } from '../api'
import { confirmToast } from '../confirmToast'

function defaultDraft(founder, profile) {
  return {
    subject: `Interested in ${founder.company}'s work`,
    body: `Hi ${founder.name.split(' ')[0]},\n\nI'm ${profile.name || '[your name]'}${profile.headline ? ', ' + profile.headline : ''}. I was interested to learn about ${founder.company}'s work.\n\nWould you be open to a short conversation about your experience building ${founder.company}? I'd appreciate any insight you could share.\n\nBest,\n${profile.name || '[your name]'}`,
    status: 'Draft'
  }
}

export default function ComposeModal({
  founder,
  user,
  profile,
  savedDraft,
  onClose,
  onSaveDraft,
  onApproveDraft,
  onSent,
  onDeleteDraft,
  onToast
}) {
  const initial = savedDraft || defaultDraft(founder, profile)
  const [to, setTo] = useState(initial.to || user?.email || '')
  const [tone, setTone] = useState(initial.tone || 'Natural')
  const [topic, setTopic] = useState(initial.topic || profile.goal || `Learning about ${founder.company}`)
  const [details, setDetails] = useState(initial.details || '')
  const [subject, setSubject] = useState(initial.subject || '')
  const [body, setBody] = useState(initial.body || '')
  const [generating, setGenerating] = useState(false)
  const [sending, setSending] = useState(false)

  const matchInfo = matchTopicReason(founder, profile)

  async function handleGenerate() {
    setGenerating(true)
    try {
      const result = await apiRequest('/api/draft', {
        method: 'POST',
        body: JSON.stringify({ id: founder.id, profile, tone, topic, details })
      })
      setSubject(result.subject)
      setBody(result.body)
      onToast('Draft ready. Review every detail before saving.')
    } catch (err) {
      onToast(err.message)
    } finally {
      setGenerating(false)
    }
  }

  function handleSave(e) {
    e.preventDefault()
    onSaveDraft(founder.id, { to, subject, body, tone, topic, details, status: 'Draft' })
    onToast('Draft saved. Approve it when you are ready to send.')
  }

  function handleApprove() {
    confirmToast({
      id: `approve-draft-${founder.id}`,
      message: 'Approve the saved draft? Unsaved changes in the editor are not included.',
      confirmLabel: 'Approve',
      onConfirm: () => {
        onApproveDraft(founder.id)
        onToast('Saved draft approved')
      }
    })
  }

  function handleSendEmail() {
    const recipient = (to || '').trim()
    if (!recipient) {
      return onToast('Enter a recipient email address and save the draft first.')
    }
    confirmToast({
      id: `send-draft-${founder.id}`,
      message: `Send this approved email to ${recipient}?`,
      confirmLabel: 'Send email',
      onConfirm: async () => {
        setSending(true)
        try {
          const result = await apiRequest('/api/send', {
            method: 'POST',
            body: JSON.stringify({
              founderId: founder.id,
              to: recipient,
              subject: savedDraft.subject,
              body: savedDraft.body
            })
          })
          onSent(founder.id, result.message)
        } catch (err) {
          onToast(err.message)
        } finally {
          setSending(false)
        }
      }
    })
  }

  function handleExportEml() {
    if (!savedDraft) return
    const toHeader = to ? `To: ${to.replace(/[\r\n]/g, ' ')}\r\n` : ''
    const content = `${toHeader}Subject: ${savedDraft.subject.replace(/[\r\n]/g, ' ')}\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${savedDraft.body.replace(/\r?\n/g, '\r\n')}`
    const url = URL.createObjectURL(new Blob([content], { type: 'message/rfc822' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${founder.id}-draft.eml`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    onToast('Draft exported as .eml')
  }

  function handleDelete() {
    confirmToast({
      id: `delete-draft-${founder.id}`,
      message: 'Delete this draft?',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        onDeleteDraft(founder.id)
        onToast('Draft deleted')
      }
    })
  }

  return (
    <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-card wide-modal">
        <div className="compose-head">
          <div>
            <div className="eyebrow">EMAIL WORKSPACE</div>
            <h2>Write to {founder.name.split(' ')[0]}</h2>
            <p>{founder.role} at {founder.company}</p>
          </div>
          <button type="button" className="close" onClick={onClose}>✕</button>
        </div>

        <div className="compose-layout">
          <div className="compose-settings">
            <div className="compose-person">
              <Avatar founder={founder} />
              <div>
                <strong>{founder.name}</strong>
                <small>{founder.company} · {founder.sector}</small>
              </div>
            </div>

            <div>
              <div className="compose-field-head">
                Email topic <span>{topic.length}/200</span>
              </div>
              <input
                maxLength={200}
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder={`e.g. Asking about building AI agents at ${founder.company}`}
              />
            </div>

            <div>
              <div className="compose-field-head">Select writing tone</div>
              <div className="tone-pills">
                {TONES.map(([label, icon]) => (
                  <button
                    type="button"
                    key={label}
                    className={`tone-pill ${tone === label ? 'active' : ''}`}
                    onClick={() => setTone(label)}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="compose-field-head">
                Details (optional) <span>{details.length}/500</span>
              </div>
              <textarea
                rows={3}
                maxLength={500}
                value={details}
                onChange={e => setDetails(e.target.value)}
                placeholder="Add a specific question or project you want mentioned…"
              />
            </div>

            <div className="compose-insight">
              <strong>✦ &nbsp; Connection evidence</strong>
              <p>{matchInfo.reason}. Verify every claim before approving.</p>
            </div>

            <button
              type="button"
              className="primary full"
              style={{ marginTop: 4 }}
              disabled={generating}
              onClick={handleGenerate}
            >
              {generating ? 'Generating…' : '✦  Generate email copy'}
            </button>
          </div>

          <form className="compose-message" onSubmit={handleSave}>
            <div className="message-heading">
              <strong>New Message</strong>
              <span>{savedDraft?.status || 'Draft'}</span>
            </div>
            <div className="compose-message-body">
              <label>
                To
                <input
                  type="email"
                  required
                  value={to}
                  onChange={e => setTo(e.target.value)}
                  placeholder="recipient@company.com"
                />
              </label>
              <label>
                Subject
                <input
                  required
                  maxLength={200}
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                />
              </label>
              <label>
                Message
                <textarea
                  rows={11}
                  required
                  maxLength={10000}
                  value={body}
                  onChange={e => setBody(e.target.value)}
                />
              </label>
              <div className="compose-footer">
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                  {wordCount(body)} words · edit freely
                </span>
                <button type="submit" className="primary">Save draft &nbsp; →</button>
              </div>
            </div>
          </form>
        </div>

        {savedDraft && (
          <div className="draft-actions">
            <button type="button" className="outline" onClick={handleApprove}>
              {savedDraft.status === 'Approved' ? '✓ Approved' : 'Approve saved draft'}
            </button>
            {savedDraft.status === 'Approved' && (
              <button type="button" className="primary" disabled={sending} onClick={handleSendEmail}>
                {sending ? 'Sending…' : 'Send email →'}
              </button>
            )}
            <button type="button" className="outline" onClick={handleExportEml}>Download .eml</button>
            <button type="button" className="text-button" onClick={handleDelete}>Delete draft</button>
          </div>
        )}
      </div>
    </div>
  )
}
