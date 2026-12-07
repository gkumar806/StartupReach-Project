import React, { useState } from 'react'
import Avatar from './Avatar'
import { apiRequest, matchTopicReason } from '../api'

export default function DiscoverPage({
  founders,
  profile,
  profileConfirmed,
  saved,
  drafts,
  scores,
  onSetScores,
  onToggleSave,
  onViewFounder,
  onCompose,
  onNavigate,
  onToast
}) {
  const [query, setQuery] = useState('')
  const [sector, setSector] = useState('All sectors')
  const [locationFilter, setLocationFilter] = useState('All locations')
  const [roleFilter, setRoleFilter] = useState('All roles')
  const [view, setView] = useState('cards')
  const [ranking, setRanking] = useState(false)

  const hasAiScores = Object.keys(scores).length > 0

  const filtered = founders
    .filter(f => {
      const textMatch = `${f.name} ${f.role} ${f.company} ${f.description} ${(f.tags || []).join(' ')}`
        .toLowerCase()
        .includes(query.toLowerCase())
      const sectorMatch = sector === 'All sectors' || f.sector === sector
      const locMatch = locationFilter === 'All locations' || f.location === locationFilter
      const roleLower = f.role.toLowerCase()
      const roleOk =
        roleFilter === 'All roles' ||
        (roleFilter === 'CEO / Founder' && (roleLower.includes('ceo') || roleLower === 'founder' || roleLower === 'co-founder')) ||
        (roleFilter === 'CTO / Engineering' && (roleLower.includes('cto') || f.tags?.includes('engineering'))) ||
        (roleFilter === 'Product' && (roleLower.includes('product') || f.tags?.includes('product')))
      return textMatch && sectorMatch && locMatch && roleOk
    })
    .sort((a, b) => {
      const scoreA = scores[a.id] ?? matchTopicReason(a, profile).score
      const scoreB = scores[b.id] ?? matchTopicReason(b, profile).score
      return scoreB - scoreA
    })

  async function handleSemanticRank() {
    setRanking(true)
    try {
      const profileText = Object.values(profile || {}).filter(Boolean).join(' ')
      const result = await apiRequest('/api/match', {
        method: 'POST',
        body: JSON.stringify({ profile: profileText })
      })
      onSetScores(result.scores || {})
      onToast('Founders ranked for your background')
    } catch (err) {
      onToast(err.message)
    } finally {
      setRanking(false)
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">DISCOVER · STEP 2 OF 3</div>
          <h1>Find Founders</h1>
          <p>Indian startup founders ranked against your background and interests.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="outline" onClick={() => onNavigate('profile')}>
            ✎ &nbsp; Edit background
          </button>
          <button type="button" className="primary" disabled={ranking} onClick={handleSemanticRank}>
            {ranking ? 'Ranking…' : '✦  Rank for me'}
          </button>
        </div>
      </div>

      <div className="mapped-progress">
        <button type="button" onClick={() => onNavigate('profile')}>
          <span>1</span>
          <div>
            <strong>Add your background</strong>
            <small>{profileConfirmed ? 'Profile confirmed' : 'Tell us about yourself'}</small>
          </div>
          <b>→</b>
        </button>
        <button type="button" className="current" onClick={() => onNavigate('discover')}>
          <span>2</span>
          <div>
            <strong>Find the right founders</strong>
            <small>Explore your matches</small>
          </div>
          <b>→</b>
        </button>
        <button type="button" onClick={() => onNavigate('drafts')}>
          <span>3</span>
          <div>
            <strong>Review your emails</strong>
            <small>Make them your own</small>
          </div>
          <b>→</b>
        </button>
      </div>

      <div className="discover-toolbar">
        <div className="discover-filter-row">
          <div className="search">
            <span>⌕</span>
            <input
              aria-label="Search founders"
              placeholder="Search by name, company, or topic"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <select aria-label="Sector" value={sector} onChange={e => setSector(e.target.value)}>
            {['All sectors', 'AI / ML', 'SaaS', 'Fintech', 'Consumer'].map(x => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
          <select aria-label="Location" value={locationFilter} onChange={e => setLocationFilter(e.target.value)}>
            {['All locations', 'Bengaluru', 'Delhi', 'Gurugram'].map(x => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
          <select aria-label="Role focus" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
            {['All roles', 'CEO / Founder', 'CTO / Engineering', 'Product'].map(x => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
          <div className="view-toggle" role="group" aria-label="Layout toggle">
            <button type="button" className={view === 'cards' ? 'active' : ''} onClick={() => setView('cards')}>
              ⊞ Cards
            </button>
            <button type="button" className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}>
              ☰ Table
            </button>
          </div>
        </div>
      </div>

      <div className="people-meta-bar">
        <div>
          <strong>{filtered.length}</strong> of {founders.length} founders shown{' '}
          {hasAiScores ? '· Personalized match order' : ''}
        </div>
        <span>Public YC sources · Zero founder email addresses stored</span>
      </div>

      {view === 'cards' ? (
        <div className="founder-grid">
          {filtered.length ? (
            filtered.map(f => {
              const m = matchTopicReason(f, profile)
              const hasAi = scores[f.id] !== undefined
              const hasMatch = hasAi || m.score > 0
              const relevanceText = hasAi
                ? `${Math.round(scores[f.id] * 100)}% Match${m.score ? ` · ${m.reason}` : ''}`
                : m.score
                  ? m.reason
                  : `${f.sector} · ${f.location}`

              return (
                <article className="founder-card" key={f.id}>
                  <div className="card-top">
                    <div className="person">
                      <Avatar founder={f} />
                      <div>
                        <strong>{f.name}</strong>
                        <small>{f.role}</small>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`icon-button ${saved.includes(f.id) ? 'saved' : ''}`}
                      onClick={() => onToggleSave(f.id)}
                      aria-label={`${saved.includes(f.id) ? 'Unsave' : 'Save'} founder`}
                    >
                      {saved.includes(f.id) ? '★' : '☆'}
                    </button>
                  </div>

                  <div className="card-company-meta">
                    <strong>{f.company}</strong>
                    <span>· {f.location}</span>
                    <span className="sector-chip">{f.sector}</span>
                  </div>

                  <div className={`card-relevance ${hasAi ? 'ai-score' : hasMatch ? 'matched' : 'neutral'}`}>
                    {hasMatch ? `✦ ${relevanceText}` : relevanceText}
                  </div>
                  <p className="description">{f.description}</p>
                  <div className="card-tags">
                    {(f.tags || []).slice(0, 4).map(tag => <span key={tag}>{tag}</span>)}
                  </div>
                  <div className="card-socials">
                    {Object.keys(f.socials || {}).length ? (
                      Object.entries(f.socials).map(([label, url]) => (
                        <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>
                      ))
                    ) : (
                      <span>{f.website ? 'Company website listed' : 'No social profile listed'}</span>
                    )}
                  </div>
                  <div className="card-bottom">
                    <button type="button" className="card-link" onClick={() => onViewFounder(f.id)}>
                      View profile ↗
                    </button>
                    <button type="button" className="card-cta" onClick={() => onCompose(f.id)}>
                      {drafts[f.id] ? 'Review draft' : 'Write email'} →
                    </button>
                  </div>
                </article>
              )
            })
          ) : (
            <div className="empty">
              <div className="empty-icon">⌕</div>
              <strong>No founders match your filters</strong>
              <p>Try clearing a filter or searching a different keyword.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="people-table">
          <div className="people-table-head">
            <div>Rank</div><div>Person</div><div>Role</div><div>Company</div><div>Location</div><div>Connection</div><div />
          </div>
          {filtered.length ? (
            filtered.map((f, idx) => {
              const m = matchTopicReason(f, profile)
              return (
                <div className="people-row" key={f.id}>
                  <div className="rank">{idx + 1}</div>
                  <div className="person">
                    <Avatar founder={f} />
                    <div>
                      <strong>{f.name}</strong>
                      <small>
                        {Object.keys(f.socials || {}).length
                          ? Object.entries(f.socials).map(([label, url]) => (
                              <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label} ↗ </a>
                            ))
                          : 'Founder'}
                      </small>
                    </div>
                  </div>
                  <div className="table-role">{f.role}</div>
                  <div className="table-company">{f.company}</div>
                  <div className="table-location">{f.location}</div>
                  <div className="table-match">
                    <span>{m.reason}</span>
                    {scores[f.id] !== undefined && <small>Similarity {Math.round(scores[f.id] * 100)}%</small>}
                  </div>
                  <div className="table-actions">
                    <button type="button" className="outline btn-sm" onClick={() => onViewFounder(f.id)}>View</button>
                    <button
                      type="button"
                      className={`icon-button ${saved.includes(f.id) ? 'saved' : ''}`}
                      onClick={() => onToggleSave(f.id)}
                      aria-label={`${saved.includes(f.id) ? 'Unsave' : 'Save'} ${f.name}`}
                    >
                      {saved.includes(f.id) ? '★' : '☆'}
                    </button>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="empty">No founders match your filters. Try another search.</div>
          )}
        </div>
      )}
    </>
  )
}
