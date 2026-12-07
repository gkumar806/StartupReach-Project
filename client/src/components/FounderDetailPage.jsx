import React from 'react'
import { initials, matchTopicReason } from '../api'

export default function FounderDetailPage({
  founder,
  profile,
  scores,
  saved,
  drafts,
  onBack,
  onToggleSave,
  onCompose,
  onNavigate,
  onToast
}) {
  if (!founder) return null
  const m = matchTopicReason(founder, profile)
  const parts = founder.name.trim().split(' ')
  const firstName = parts[0] || founder.name
  const restName = parts.slice(1).join(' ')
  const hasAi = scores[founder.id] !== undefined
  const isSaved = saved.includes(founder.id)

  async function copySource() {
    try {
      await navigator.clipboard.writeText(founder.source)
      onToast('Source URL copied to clipboard')
    } catch {
      onToast(founder.source)
    }
  }

  return (
    <div className="founder-page">
      <button type="button" className="back-link" onClick={onBack}>← Back to founders</button>

      <section className="editorial-hero">
        <div className="hero-ticker">
          <span><b>SECTOR:</b> {founder.sector.toUpperCase()}</span>
          <span>·</span>
          <span><b>COMPANY:</b> {founder.company}</span>
          <span>·</span>
          <span><b>HQ:</b> {founder.location}, India</span>
          <span>·</span>
          <span>PUBLICLY SOURCED PROFILE</span>
        </div>

        <div className="editorial-hero-body">
          <div>
            <div className="editorial-kicker"><span>—</span> {founder.role} · {founder.company}</div>
            <h1>
              {firstName}
              {restName && <em>{restName}</em>}
            </h1>
            <p className="editorial-desc">{founder.description}</p>
            <div className="hero-badges">
              <span className="hero-badge gold">{founder.sector}</span>
              <span className="hero-badge coral">{founder.location}</span>
              {(founder.tags || []).map(tag => <span key={tag} className="hero-badge">{tag}</span>)}
            </div>
            <div className="hero-share-row">
              {founder.socials?.X && (
                <a className="social-btn x" href={founder.socials.X} target="_blank" rel="noopener noreferrer">𝕏 Profile ↗</a>
              )}
              {founder.socials?.LinkedIn && (
                <a className="social-btn linkedin" href={founder.socials.LinkedIn} target="_blank" rel="noopener noreferrer">in LinkedIn ↗</a>
              )}
              {founder.website && (
                <a className="social-btn" href={founder.website} target="_blank" rel="noopener noreferrer">Website ↗</a>
              )}
              <button type="button" className="social-btn gold-btn" onClick={copySource}>
                ⎘ Copy Source URL
              </button>
            </div>
          </div>

          <div className="editorial-portrait-wrap">
            <div className={`editorial-portrait ${founder.color || 'lavender'}`}>
              {founder.image ? <img src={founder.image} alt={founder.name} /> : initials(founder.name)}
              <div className="portrait-caption">
                {founder.name} · {founder.image && !founder.imageCredit ? 'Illustrative portrait' : founder.company}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="founder-action-bar">
        <div>
          <strong>Ready to reach out?</strong>{' '}
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>
            Review facts below before drafting an introduction.
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="outline" onClick={() => onToggleSave(founder.id)}>
            {isSaved ? '★ Saved' : '☆ Save founder'}
          </button>
          <button type="button" className="primary" onClick={() => onCompose(founder.id)}>
            ✦ &nbsp; {drafts[founder.id] ? 'Review draft' : 'Write an introduction'} →
          </button>
        </div>
      </div>

      <div className="founder-main-grid">
        <div>
          <section className="founder-section">
            <div className="founder-section-label">THE COMPANY</div>
            <h2>Building at {founder.company}</h2>
            <p>{founder.description}</p>
            <div className="founder-topics">
              {(founder.tags || []).map(tag => <span key={tag}>{tag}</span>)}
            </div>
          </section>

          <section className="founder-section">
            <div className="founder-section-label">THE PERSON</div>
            <h2>Background &amp; experience</h2>
            <p>{founder.background}</p>
            <p className="detail-subtle">
              Only publicly sourced details from the company/YC profile are shown. Education and experience may be incomplete.
            </p>
          </section>

          <section className="founder-match">
            <div className="founder-section-label">YOUR CONNECTION</div>
            <h2>Why this founder?</h2>
            <div className="match-explanation">
              <span>✦</span>
              <div>
                <strong>
                  {hasAi ? `Semantic similarity ${Math.round(scores[founder.id] * 100)}% · ${m.reason}` : m.reason}
                </strong>
                <p>
                  {m.score
                    ? 'Based on overlap between your confirmed profile and company topic tags. A topic overlap is not a verified personal connection.'
                    : 'Add interests, skills, and projects to your background to highlight topic overlaps.'}
                </p>
              </div>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate('profile')} style={{ marginTop: 8, paddingLeft: 0 }}>
              Update your background →
            </button>
          </section>
        </div>

        <aside className="founder-side">
          <div className="founder-side-title">AT A GLANCE</div>
          <div><small>COMPANY</small><strong>{founder.company}</strong></div>
          <div><small>ROLE</small><strong>{founder.role}</strong></div>
          <div><small>LOCATION</small><strong>{founder.location}, India</strong></div>
          <div><small>INDUSTRY</small><strong>{founder.sector}</strong></div>
          <div>
            <small>PUBLIC SOURCE</small>
            <a href={founder.source} target="_blank" rel="noopener noreferrer">View YC source ↗</a>
          </div>
          {founder.website && (
            <div>
              <small>COMPANY WEBSITE</small>
              <a href={founder.website} target="_blank" rel="noopener noreferrer">Visit website ↗</a>
            </div>
          )}
          <div>
            <small>SOCIAL PROFILE</small>
            {Object.keys(founder.socials || {}).length ? (
              Object.entries(founder.socials).map(([label, url]) => (
                <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>
              ))
            ) : (
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Not available</span>
            )}
          </div>
          <p>Information may change. Always verify facts before referencing them.</p>
        </aside>
      </div>

      {founder.imageCredit && (
        <div className="photo-credit">
          {founder.imageCredit}{' '}
          <a href={founder.imageSource} target="_blank" rel="noopener noreferrer">Image source</a> ·{' '}
          <a href={founder.imageLicense} target="_blank" rel="noopener noreferrer">License</a>
        </div>
      )}
    </div>
  )
}
