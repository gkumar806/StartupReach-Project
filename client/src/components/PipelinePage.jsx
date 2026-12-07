import React, { useState } from 'react'
import Avatar from './Avatar'
import { STAGES, formatShortDate, getFounderStage, isOverdue } from '../api'

function formatEventTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function PipelinePage({
  founders,
  saved,
  drafts,
  notes,
  outboxEmails = [],
  liveConnected = false,
  onMoveStage,
  onEditTrack,
  onOpenOutbox,
  onNavigate
}) {
  const [trackerView, setTrackerView] = useState('pipeline')
  const [trackerQuery, setTrackerQuery] = useState('')
  const [dragOverStage, setDragOverStage] = useState('')

  const latestMailByFounder = new Map()
  for (const mail of outboxEmails) {
    if (mail.founderId && !latestMailByFounder.has(mail.founderId)) {
      latestMailByFounder.set(mail.founderId, mail)
    }
  }

  const totalOpens = outboxEmails.reduce((sum, m) => sum + (m.openCount || 0), 0)
  const totalReplies = outboxEmails.filter(m => (m.replies || []).length > 0).length

  const allTrackedIds = founders
    .filter(f => saved.includes(f.id) || drafts[f.id] || notes[f.id])
    .map(f => f.id)

  const filteredIds = allTrackedIds.filter(id => {
    const f = founders.find(item => item.id === id)
    return `${f.name} ${f.company} ${notes[id]?.note || ''}`
      .toLowerCase()
      .includes(trackerQuery.toLowerCase())
  })

  const pendingActions = allTrackedIds
    .map(id => ({
      id,
      founder: founders.find(item => item.id === id),
      stage: getFounderStage(id, drafts, notes),
      date: notes[id]?.date || '',
      note: notes[id]?.note || ''
    }))
    .filter(item => item.stage !== 'Closed' && (item.date || ['Draft', 'Approved', 'Follow-up'].includes(item.stage)))
    .sort((a, b) => (a.date || '9999-99-99').localeCompare(b.date || '9999-99-99'))

  function renderTelemetryBadge(founderId) {
    const mail = latestMailByFounder.get(founderId)
    if (!mail) return null
    if ((mail.replies || []).length > 0) {
      return <span className="telemetry-pill replied">↩ Replied</span>
    }
    if ((mail.openCount || 0) > 0) {
      return <span className="telemetry-pill opened">◉ Opened {mail.openCount}×</span>
    }
    return <span className="telemetry-pill sent">✓ Sent · Unopened</span>
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR RELATIONSHIPS</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1>Outreach tracker</h1>
            <span className={`live-pill ${liveConnected ? 'online' : ''}`}>
              <i /> {liveConnected ? 'Live' : 'Connecting'}
            </span>
          </div>
          <p>Monitor live email opens and replies, manage follow-ups, and drag cards across stages.</p>
        </div>
        <button type="button" className="outline" onClick={() => onNavigate('discover')}>
          ＋ &nbsp; Find founders
        </button>
      </div>

      <div className="tracker-summary">
        <div><span>✉</span><div><small>Emails sent</small><strong>{outboxEmails.length}</strong></div></div>
        <div><span>◉</span><div><small>Email opens</small><strong>{totalOpens}</strong></div></div>
        <div><span>↩</span><div><small>Replies received</small><strong>{totalReplies}</strong></div></div>
        <div><span>◷</span><div><small>Pending actions</small><strong>{pendingActions.length}</strong></div></div>
      </div>

      <section className="action-tracker">
        <div className="action-tracker-head">
          <div>
            <strong>Live Email Activity</strong>
            <small>Real-time delivery, open, and reply events across sent outreach</small>
          </div>
          <button type="button" className="outline btn-sm" onClick={onOpenOutbox}>
            View all threads →
          </button>
        </div>

        {outboxEmails.length ? (
          outboxEmails.slice(0, 5).map(mail => {
            const replies = mail.replies || []
            const events = mail.events || []
            const opens = mail.openCount || 0
            const latestEvent = events[events.length - 1]
            const statusText = replies.length
              ? `Replied (${replies.length})`
              : opens > 0
                ? `Opened ${opens}×`
                : 'Sent'
            return (
              <div className="action-row" key={mail.id} onClick={onOpenOutbox}>
                <div className={`action-icon ${replies.length ? 'replied' : opens > 0 ? 'opened' : 'next'}`}>
                  {replies.length ? '↩' : opens > 0 ? '◉' : '✓'}
                </div>
                <div className="action-info">
                  <strong>{mail.subject}</strong>
                  <div className="action-meta">
                    <span className={`action-badge ${replies.length ? 'replied' : opens > 0 ? 'opened' : 'next'}`}>
                      {statusText.toUpperCase()}
                    </span>
                    <span>
                      To: {mail.founderName ? `${mail.founderName} (${mail.company})` : mail.to}
                      {latestEvent?.detail ? ` · ${latestEvent.detail}` : ''}
                    </span>
                  </div>
                </div>
                <div className="date-pill">
                  {formatEventTime(mail.lastEventAt || mail.createdAt)}
                </div>
              </div>
            )
          })
        ) : (
          <div className="action-row" style={{ cursor: 'default' }}>
            <div className="action-info">
              <strong style={{ color: 'var(--muted)', fontWeight: 500 }}>
                No emails dispatched yet. Send an approved draft to track opens and replies live here.
              </strong>
            </div>
          </div>
        )}
      </section>

      <section className="action-tracker">
        <div className="action-tracker-head">
          <div>
            <strong>What's Next · Action Tracker</strong>
            <small>Contacts with due follow-ups or drafts awaiting review</small>
          </div>
          <span className="status-chip">{pendingActions.length} pending</span>
        </div>

        {pendingActions.length ? (
          pendingActions.slice(0, 5).map(item => {
            const overdue = isOverdue(item.date)
            const badge = overdue ? 'OVERDUE' : 'NEXT STEP'
            const rightLabel = item.date ? formatShortDate(item.date) : item.stage
            return (
              <div className="action-row" key={item.id} onClick={() => onEditTrack(item.id)}>
                <div className={`action-icon ${overdue ? 'overdue' : 'next'}`}>{overdue ? '!' : '◷'}</div>
                <div className="action-info">
                  <strong>{item.founder.name}</strong>
                  <div className="action-meta">
                    <span className={`action-badge ${overdue ? 'overdue' : 'next'}`}>{badge}</span>
                    <span>{item.founder.role} · {item.founder.company}</span>
                  </div>
                </div>
                <div className={`date-pill ${overdue ? 'overdue' : ''}`}>◷ &nbsp; {rightLabel}</div>
              </div>
            )
          })
        ) : (
          <div className="action-row" style={{ cursor: 'default' }}>
            <div className="action-info">
              <strong style={{ color: 'var(--muted)', fontWeight: 500 }}>
                No pending follow-ups yet. Save a founder or set a follow-up date on any card below.
              </strong>
            </div>
          </div>
        )}

        <div className="action-tracker-foot">
          <span>SHOWING {Math.min(5, pendingActions.length)} OF {pendingActions.length} PENDING ACTIONS</span>
          {pendingActions.some(x => isOverdue(x.date))
            ? <span className="needs-action-dot">● NEEDS ACTION</span>
            : <span>✓ ON TRACK</span>}
        </div>
      </section>

      <div className="tracker-toolbar">
        <div className="search">
          <span>⌕</span>
          <input
            aria-label="Search contacts"
            placeholder="Search contacts, companies, or notes…"
            value={trackerQuery}
            onChange={e => setTrackerQuery(e.target.value)}
          />
        </div>
        <div className="view-toggle" role="group" aria-label="Tracker view toggle">
          <button type="button" className={trackerView === 'pipeline' ? 'active' : ''} onClick={() => setTrackerView('pipeline')}>
            ▥ Pipeline
          </button>
          <button type="button" className={trackerView === 'list' ? 'active' : ''} onClick={() => setTrackerView('list')}>
            ☰ List
          </button>
        </div>
      </div>

      {trackerView === 'pipeline' ? (
        <div className="board">
          {STAGES.map(stage => {
            const list = filteredIds.filter(id => getFounderStage(id, drafts, notes) === stage)
            return (
              <div
                key={stage}
                className={`board-column ${dragOverStage === stage ? 'drag-over' : ''}`}
                onDragOver={e => {
                  e.preventDefault()
                  setDragOverStage(stage)
                }}
                onDragLeave={() => setDragOverStage('')}
                onDrop={e => {
                  e.preventDefault()
                  setDragOverStage('')
                  const id = e.dataTransfer.getData('text/plain')
                  if (id) onMoveStage(id, stage)
                }}
              >
                <div className="board-head">
                  <span>{stage}</span>
                  <b>{list.length}</b>
                </div>
                {list.length ? (
                  list.map(id => {
                    const f = founders.find(item => item.id === id)
                    const overdue = isOverdue(notes[id]?.date)
                    return (
                      <div
                        key={id}
                        className="board-card"
                        draggable
                        onDragStart={e => e.dataTransfer.setData('text/plain', id)}
                      >
                        {overdue && <span className="overdue-chip">Overdue</span>}
                        <div className="person">
                          <Avatar founder={f} />
                          <div>
                            <strong>{f.name}</strong>
                            <small>{f.company}</small>
                          </div>
                        </div>
                        {renderTelemetryBadge(id)}
                        <p>{notes[id]?.note || 'No notes added yet'}</p>
                        {notes[id]?.date && <div className="due">→ {formatShortDate(notes[id].date)}</div>}
                        <button type="button" onClick={() => onEditTrack(id)}>Update details ↗</button>
                      </div>
                    )
                  })
                ) : (
                  <div className="board-empty">Drop contact here</div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="panel">
          {filteredIds.length ? (
            filteredIds.map(id => {
              const f = founders.find(item => item.id === id)
              return (
                <div className="list-row" key={id}>
                  <div className="person">
                    <Avatar founder={f} />
                    <div>
                      <strong>{f.name}</strong>
                      <small>{f.company} · {notes[id]?.note || 'No notes'}</small>
                    </div>
                  </div>
                  {renderTelemetryBadge(id)}
                  {notes[id]?.date && (
                    <span className={`date-pill ${isOverdue(notes[id].date) ? 'overdue' : ''}`}>
                      {formatShortDate(notes[id].date)}
                    </span>
                  )}
                  <span className="status-chip">{getFounderStage(id, drafts, notes)}</span>
                  <button type="button" className="outline btn-sm" onClick={() => onEditTrack(id)}>Update →</button>
                </div>
              )
            })
          ) : (
            <div className="empty">
              <strong>No tracked contacts yet</strong>
              <p>Save founders or create drafts to track your outreach pipeline.</p>
            </div>
          )}
        </div>
      )}
    </>
  )
}
