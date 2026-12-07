import React from 'react'

const CRUMBS = {
  landing: 'Home',
  discover: 'Find founders',
  'client-profile': 'My profile',
  profile: 'My background',
  drafts: 'Email drafts',
  pipeline: 'Outreach tracker',
  founder: 'Founder profile',
  'founder-portal': 'Startup profile',
  'founder-inquiries': 'Incoming inquiries'
}

export default function Header({ page, user, theme, onToggleTheme, onOpenResume, onOpenOutbox }) {
  const isFounder = user?.role === 'founder'

  return (
    <header>
      <div className="breadcrumb">
        {isFounder ? 'Founder Portal' : 'Client Workspace'} <span>/</span> <strong>{CRUMBS[page] || 'Workspace'}</strong>
      </div>
      <div className="header-right">
        <button type="button" className="outline btn-sm" onClick={onToggleTheme}>
          {theme === 'dark' ? '☀ Light' : '☾ Dark'}
        </button>
        {!isFounder && (
          <>
            <button type="button" className="outline btn-sm" onClick={onOpenOutbox}>
              ✉ Outbox
            </button>
            <button type="button" className="outline btn-sm" onClick={onOpenResume}>
              ↑ Upload resume
            </button>
          </>
        )}
      </div>
    </header>
  )
}
