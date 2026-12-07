import React from 'react'
import { initials } from '../api'

export default function Sidebar({
  page,
  user,
  onNavigate,
  profile,
  founderCount,
  draftCount,
  trackedCount,
  onOpenResume,
  onLogout
}) {
  const isFounder = user?.role === 'founder'

  return (
    <aside className="sidebar">
      <div className="brand" onClick={() => onNavigate('landing')} role="button" tabIndex={0}>
        <span className="logo">✳</span>
        <div>
          startup<span>reach</span>
          <small>INDIAN STARTUP OUTREACH</small>
        </div>
      </div>

      <div
        className="workspace"
        onClick={() => onNavigate(isFounder ? 'founder-portal' : 'client-profile')}
        role="button"
        tabIndex={0}
      >
        <div className="workspace-avatar">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.fullName} style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }} />
          ) : (
            initials(profile.name || user?.fullName || 'Y')
          )}
        </div>
        <div>
          <strong>{profile.name || user?.fullName || 'Your workspace'}</strong>
          <small>{isFounder ? 'Founder account' : (profile.headline || 'Complete your background')}</small>
        </div>
        <span>✎</span>
      </div>

      <div className="nav-heading">{isFounder ? 'FOUNDER PORTAL' : 'CLIENT WORKSPACE'}</div>
      <nav>
        {isFounder ? (
          <>
            <button
              type="button"
              className={`nav ${page === 'founder-portal' ? 'active' : ''}`}
              onClick={() => onNavigate('founder-portal')}
            >
              <span>▤</span> Startup profile
            </button>
            <button
              type="button"
              className={`nav ${page === 'founder-inquiries' ? 'active' : ''}`}
              onClick={() => onNavigate('founder-inquiries')}
            >
              <span>✉</span> Inquiries
            </button>
            <button
              type="button"
              className={`nav ${page === 'discover' || page === 'founder' ? 'active' : ''}`}
              onClick={() => onNavigate('discover')}
            >
              <span>⌘</span> Startup directory <i>{founderCount}</i>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={`nav ${page === 'discover' || page === 'founder' ? 'active' : ''}`}
              onClick={() => onNavigate('discover')}
            >
              <span>⌘</span> Find founders <i>{founderCount}</i>
            </button>
            <button
              type="button"
              className={`nav ${page === 'client-profile' ? 'active' : ''}`}
              onClick={() => onNavigate('client-profile')}
            >
              <span>◉</span> My profile
            </button>
            <button
              type="button"
              className={`nav ${page === 'profile' ? 'active' : ''}`}
              onClick={() => onNavigate('profile')}
            >
              <span>▤</span> My background
            </button>
            <button
              type="button"
              className={`nav ${page === 'drafts' ? 'active' : ''}`}
              onClick={() => onNavigate('drafts')}
            >
              <span>✉</span> Email drafts <i>{draftCount}</i>
            </button>
            <button
              type="button"
              className={`nav ${page === 'pipeline' ? 'active' : ''}`}
              onClick={() => onNavigate('pipeline')}
            >
              <span>▦</span> Outreach tracker <i>{trackedCount}</i>
            </button>
          </>
        )}
      </nav>

      <div className="sidebar-bottom">
        {!isFounder && (
          <div className="sidebar-card">
            <div className="side-spark">✧</div>
            <strong>Build your network,<br />one conversation at a time.</strong>
            <p>Upload a resume or add your story to discover relevant Indian startup founders.</p>
            <button type="button" onClick={onOpenResume}>↑ Upload resume</button>
          </div>
        )}
        <div className="side-user">
          <div className="user-avatar">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.fullName} style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }} />
            ) : (
              initials(user?.fullName || 'U')
            )}
          </div>
          <div>
            <strong>{user?.fullName || 'Account'}</strong>
            <small>{user?.role?.toUpperCase()} · {user?.email || ''}</small>
          </div>
          <button type="button" className="text-button" onClick={onLogout} style={{ marginLeft: 'auto', fontSize: 11 }}>
            Sign out
          </button>
        </div>
      </div>
    </aside>
  )
}
