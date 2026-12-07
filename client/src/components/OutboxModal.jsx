import React, { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../api'

export default function OutboxModal({ initialMessages = [], onMessagesLoaded, onClose, onToast }) {
  const [messages, setMessages] = useState(initialMessages)
  const [loading, setLoading] = useState(initialMessages.length === 0)

  useEffect(() => {
    setMessages(initialMessages)
  }, [initialMessages])

  const loadOutbox = useCallback(() => {
    setLoading(true)
    apiRequest('/api/outbox')
      .then(data => {
        const list = data.messages || []
        setMessages(list)
        onMessagesLoaded?.(list)
      })
      .catch(err => onToast(err.message))
      .finally(() => setLoading(false))
  }, [onMessagesLoaded, onToast])

  useEffect(() => {
    loadOutbox()
  }, [loadOutbox])

  return (
    <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-card wide-modal">
        <div className="modal-head">
          <div>
            <div className="eyebrow">LIVE OUTBOX HISTORY</div>
            <h2>Sent Emails</h2>
            <p>Track delivery, opens, and founder replies in real time.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" className="outline btn-sm" onClick={loadOutbox}>↻ Refresh</button>
            <button type="button" className="close" onClick={onClose}>✕</button>
          </div>
        </div>

        {loading ? (
          <div className="empty">Loading sent emails…</div>
        ) : messages.length ? (
          <div className="inbox-list">
            {messages.map(msg => {
              const replies = msg.replies || []
              const opens = msg.openCount || 0
              return (
                <div className="inbox-item" key={msg.id}>
                  <div className="inbox-item-head">
                    <strong>{msg.subject}</strong>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {opens > 0 && <span className="telemetry-pill opened">◉ Opened {opens}×</span>}
                      <span className="status-chip">{replies.length ? 'Replied' : msg.status}</span>
                    </div>
                  </div>
                  <small style={{ color: 'var(--muted)' }}>
                    To: {msg.to}
                    {msg.founderName ? ` · ${msg.founderName} (${msg.company})` : ''}
                    {msg.createdAt ? ` · Sent ${new Date(msg.createdAt).toLocaleString()}` : ''}
                    {msg.openedAt ? ` · First opened ${new Date(msg.openedAt).toLocaleString()}` : ''}
                  </small>
                  <pre>{msg.body}</pre>

                  {replies.length > 0 && (
                    <div className="reply-thread">
                      {replies.map((reply, idx) => (
                        <div className="reply-item" key={reply._id || idx}>
                          <div className="reply-item-head">
                            <strong>↩ Reply from {reply.senderName}</strong>
                            <small>
                              {reply.senderEmail}
                              {reply.createdAt ? ` · ${new Date(reply.createdAt).toLocaleString()}` : ''}
                            </small>
                          </div>
                          <p>{reply.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="empty">
            <div className="empty-icon">✉</div>
            <strong>No emails sent yet</strong>
            <p>Approve a draft and click “Send email” to dispatch and track it here.</p>
          </div>
        )}
      </div>
    </div>
  )
}
