import React from 'react'
import Avatar from './Avatar'
import { wordCount } from '../api'

export default function DraftsPage({ founders, drafts, onCompose, onNavigate }) {
  const entries = Object.entries(drafts)
    .map(([id, draft]) => ({ id, draft, founder: founders.find(f => f.id === id) }))
    .filter(item => item.founder)

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR WORDS, YOUR CALL · STEP 3 OF 3</div>
          <h1>Email drafts</h1>
          <p>Review, personalize, and approve every introduction before sending.</p>
        </div>
        <button type="button" className="outline" onClick={() => onNavigate('discover')}>
          ← &nbsp; Explore founders
        </button>
      </div>

      <div className="panel">
        <div className="panel-title">
          <div>
            <h2>Your drafts <span className="count-pill">{entries.length}</span></h2>
            <p>Every draft is editable before approval and delivery.</p>
          </div>
        </div>

        {entries.length ? (
          entries.map(({ id, draft, founder }) => (
            <div className="list-row" key={id}>
              <div className="person">
                <Avatar founder={founder} />
                <div>
                  <strong>{founder.name}</strong>
                  <small>{founder.company} · {draft.subject} ({wordCount(draft.body)} words)</small>
                </div>
              </div>
              <span className="status-chip">{draft.status}</span>
              <button type="button" className="outline btn-sm" onClick={() => onCompose(id)}>
                Open workspace →
              </button>
            </div>
          ))
        ) : (
          <div className="empty">
            <div className="empty-icon">✉</div>
            <strong>No drafts yet</strong>
            <p>Pick a founder from the directory and start a thoughtful introduction.</p>
            <button type="button" className="primary" onClick={() => onNavigate('discover')}>
              Discover founders
            </button>
          </div>
        )}
      </div>
    </>
  )
}
