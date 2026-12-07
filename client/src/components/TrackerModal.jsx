import React, { useState } from 'react'
import { STAGES, getFounderStage } from '../api'

export default function TrackerModal({ founder, drafts, notes, onSave, onClose }) {
  const existing = notes[founder.id] || {}
  const [status, setStatus] = useState(getFounderStage(founder.id, drafts, notes))
  const [date, setDate] = useState(existing.date || '')
  const [note, setNote] = useState(existing.note || '')

  function handleSubmit(e) {
    e.preventDefault()
    onSave(founder.id, { stage: status, date, note })
  }

  return (
    <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <div className="eyebrow">OUTREACH DETAILS</div>
            <h2>{founder.name}</h2>
            <p>{founder.role} · {founder.company}</p>
          </div>
          <button type="button" className="close" onClick={onClose}>✕</button>
        </div>

        <form className="track-form" onSubmit={handleSubmit}>
          <label>
            Stage
            <select value={status} onChange={e => setStatus(e.target.value)}>
              {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Follow-up date
            <input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </label>
          <label>
            Notes
            <textarea
              rows={4}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Add a reminder or record what happened…"
            />
          </label>
          <p className="tiny">Stages and replies are manually recorded and do not confirm real email delivery.</p>
          <div className="modal-actions">
            <button type="button" className="outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary">Save details</button>
          </div>
        </form>
      </div>
    </div>
  )
}
