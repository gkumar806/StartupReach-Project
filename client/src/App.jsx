import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { apiRequest, readTheme } from './api'
import LandingPage from './components/LandingPage'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import BackgroundPage from './components/BackgroundPage'
import DiscoverPage from './components/DiscoverPage'
import FounderDetailPage from './components/FounderDetailPage'
import DraftsPage from './components/DraftsPage'
import PipelinePage from './components/PipelinePage'
import ClientProfilePage from './components/ClientProfilePage'
import FounderDashboardPage from './components/FounderDashboardPage'
import ComposeModal from './components/ComposeModal'
import TrackerModal from './components/TrackerModal'
import ResumeModal from './components/ResumeModal'
import OutboxModal from './components/OutboxModal'
import AuthModal from './components/AuthModal'

export default function App() {
  const [user, setUser] = useState(null)
  const [founders, setFounders] = useState([])
  const [profile, setProfile] = useState({})
  const [extractedProfile, setExtractedProfile] = useState(null)
  const [profileConfirmed, setProfileConfirmed] = useState(false)
  const [drafts, setDrafts] = useState({})
  const [saved, setSaved] = useState([])
  const [notes, setNotes] = useState({})
  const [scores, setScores] = useState({})
  const [outboxEmails, setOutboxEmails] = useState([])
  const [resumes, setResumes] = useState([])
  const [liveConnected, setLiveConnected] = useState(false)
  const [liveInquiryTick, setLiveInquiryTick] = useState(0)

  const [page, setPage] = useState(() => {
    try {
      return sessionStorage.getItem('sr-page') || 'landing'
    } catch {
      return 'landing'
    }
  })
  const [currentFounderId, setCurrentFounderId] = useState(() => {
    try {
      return sessionStorage.getItem('sr-founder-id') || ''
    } catch {
      return ''
    }
  })
  const [composeFounderId, setComposeFounderId] = useState('')
  const [trackFounderId, setTrackFounderId] = useState('')
  const [resumeOpen, setResumeOpen] = useState(false)
  const [outboxOpen, setOutboxOpen] = useState(false)
  const [authModal, setAuthModal] = useState(null)
  const [theme, setTheme] = useState(readTheme)
  const [bootstrapping, setBootstrapping] = useState(true)
  const [hydrated, setHydrated] = useState(false)

  const syncTimer = useRef(null)

  const showToast = useCallback((message, type) => {
    const text = String(message || '')
    if (!text) return
    if (type === 'error' || /fail|error|invalid|must be|required|unavailable|not found|not configured|expired|unable/i.test(text)) {
      toast.error(text)
    } else if (type === 'info' || /opened your email|moved |signed out|removed|deleted/i.test(text)) {
      toast.info(text)
    } else {
      toast.success(text)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('sr-theme', theme)
    } catch {}
  }, [theme])

  const applyBootstrap = useCallback((data, defaultPage = '') => {
    setFounders(data.founders || [])
    if (!data.user) {
      setUser(null)
      setHydrated(false)
      setPage('landing')
      return
    }
    setUser(data.user)
    if (data.user.role === 'founder') {
      setOutboxEmails([])
      setResumes([])
      setHydrated(true)
      setPage(prev => {
        if (defaultPage) return defaultPage
        return ['founder-portal', 'founder-inquiries', 'discover', 'founder'].includes(prev) ? prev : 'founder-portal'
      })
      return
    }
    const state = data.state || {}
    const nextProfile = state.profile || {}
    setOutboxEmails(data.outboxEmails || [])
    setResumes(data.resumes || [])
    setProfile(nextProfile)
    setDrafts(state.drafts || {})
    setSaved(state.saved || [])
    setNotes(state.notes || {})
    setProfileConfirmed(Boolean(state.profileConfirmed ?? Object.values(nextProfile).some(Boolean)))
    setHydrated(true)
    setPage(prev => {
      if (defaultPage) return defaultPage
      return ['discover', 'client-profile', 'profile', 'drafts', 'pipeline', 'founder'].includes(prev) ? prev : 'discover'
    })
  }, [])

  const loadForUser = useCallback(async (activeUser, targetPage = '') => {
    const data = await apiRequest('/api/bootstrap')
    applyBootstrap({ ...data, user: data.user || activeUser }, targetPage || (activeUser.role === 'founder' ? 'founder-portal' : 'discover'))
  }, [applyBootstrap])

  useEffect(() => {
    apiRequest('/api/bootstrap')
      .then(data => applyBootstrap(data))
      .catch(err => showToast(err.message))
      .finally(() => setBootstrapping(false))
  }, [applyBootstrap, showToast])

  useEffect(() => {
    if (!hydrated || !user || user.role !== 'client') return
    clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(() => {
      apiRequest('/api/workspace', {
        method: 'PUT',
        body: JSON.stringify({
          state: { profile, profileConfirmed, drafts, saved, notes }
        })
      }).catch(err => showToast(err.message))
    }, 350)
  }, [hydrated, user, profile, profileConfirmed, drafts, saved, notes, showToast])

  useEffect(() => {
    if (!user) {
      setLiveConnected(false)
      return
    }
    const es = new EventSource('/api/events/stream', { withCredentials: true })

    es.addEventListener('connected', () => setLiveConnected(true))
    es.onerror = () => setLiveConnected(false)

    es.addEventListener('email_sent', e => {
      try {
        const entry = JSON.parse(e.data)
        setOutboxEmails(prev => [entry, ...prev.filter(item => item.id !== entry.id)])
      } catch {}
    })

    es.addEventListener('email_opened', e => {
      try {
        const updated = JSON.parse(e.data)
        setOutboxEmails(prev =>
          prev.map(item =>
            item.id === updated.id
              ? {
                  ...item,
                  openCount: updated.openCount,
                  openedAt: updated.openedAt,
                  lastEventAt: updated.lastEventAt,
                  events: updated.events
                }
              : item
          )
        )
        showToast(`${updated.founderName || updated.to} opened your email`)
      } catch {}
    })

    es.addEventListener('founder_replied', e => {
      try {
        const payload = JSON.parse(e.data)
        setOutboxEmails(prev =>
          prev.map(item =>
            item.id === payload.inquiryId
              ? {
                  ...item,
                  replies: payload.replies,
                  events: payload.events,
                  lastEventAt: payload.lastEventAt
                }
              : item
          )
        )
        if (payload.founderId) {
          setDrafts(prev =>
            prev[payload.founderId]
              ? { ...prev, [payload.founderId]: { ...prev[payload.founderId], status: 'Replied' } }
              : prev
          )
        }
        showToast(`New reply from ${payload.founderName || 'founder'}`)
      } catch {}
    })

    es.addEventListener('new_inquiry', e => {
      try {
        const entry = JSON.parse(e.data)
        setLiveInquiryTick(t => t + 1)
        showToast(`New inquiry from ${entry.senderName || entry.senderEmail}`)
      } catch {}
    })

    return () => {
      setLiveConnected(false)
      es.close()
    }
  }, [user, showToast])

  useEffect(() => {
    const onKeyDown = e => {
      if (e.key === 'Escape') {
        setComposeFounderId('')
        setTrackFounderId('')
        setResumeOpen(false)
        setOutboxOpen(false)
        setAuthModal(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    try {
      sessionStorage.setItem('sr-page', page)
      sessionStorage.setItem('sr-founder-id', currentFounderId)
    } catch {}
  }, [page, currentFounderId])

  function navigate(next) {
    if (next !== 'landing' && !user) {
      setAuthModal({ mode: 'login', role: 'client' })
      return
    }
    setPage(next)
    window.scrollTo(0, 0)
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } catch {}
    setUser(null)
    setHydrated(false)
    setProfile({})
    setExtractedProfile(null)
    setProfileConfirmed(false)
    setDrafts({})
    setSaved([])
    setNotes({})
    setScores({})
    setOutboxEmails([])
    setResumes([])
    setPage('landing')
    showToast('Signed out')
  }

  function handleUserUpdated(updatedUser) {
    setUser(updatedUser)
    if (updatedUser.role === 'founder' && updatedUser.founderProfileId) {
      setFounders(prev =>
        prev.map(f =>
          f.id === updatedUser.founderProfileId ? { ...f, image: updatedUser.avatarUrl || '' } : f
        )
      )
    }
  }

  async function handleActivateResume(resumeId) {
    try {
      const data = await apiRequest(`/api/resumes/${resumeId}/activate`, { method: 'POST' })
      const nextResume = data.resume
      setResumes(prev => prev.map(r => ({ ...r, isActive: r.id === resumeId })))
      if (nextResume?.parsedProfile) {
        setExtractedProfile({ ...profile, ...nextResume.parsedProfile })
        setProfileConfirmed(false)
        setPage('profile')
        showToast(`Loaded "${nextResume.originalFilename}". Confirm your facts to apply.`)
      }
    } catch (err) {
      showToast(err.message)
    }
  }

  async function handleDeleteResume(resumeId) {
    try {
      await apiRequest(`/api/resumes/${resumeId}`, { method: 'DELETE' })
      setResumes(prev => prev.filter(r => r.id !== resumeId))
      showToast('Resume removed from history')
    } catch (err) {
      showToast(err.message)
    }
  }

  function handleToggleSave(id) {
    setSaved(prev => {
      const exists = prev.includes(id)
      const next = exists ? prev.filter(item => item !== id) : [...prev, id]
      showToast(exists ? 'Founder removed from saved' : 'Founder saved to tracker')
      return next
    })
  }

  function handleMoveStage(id, nextStage) {
    const f = founders.find(item => item.id === id)
    if (!f) return
    if (drafts[id]) {
      setDrafts(prev => ({ ...prev, [id]: { ...prev[id], status: nextStage } }))
    } else {
      setNotes(prev => ({ ...prev, [id]: { ...(prev[id] || {}), stage: nextStage } }))
    }
    showToast(`Moved ${f.name} to ${nextStage}`)
  }

  const trackedCount = founders.filter(f => saved.includes(f.id) || drafts[f.id] || notes[f.id]).length
  const currentFounder = founders.find(f => f.id === currentFounderId)
  const composeFounder = founders.find(f => f.id === composeFounderId)
  const trackFounder = founders.find(f => f.id === trackFounderId)

  return (
    <>
      {bootstrapping ? (
        <div className="app-loader">
          <div className="app-loader-spinner" />
          <span>Loading workspace…</span>
        </div>
      ) : page === 'landing' || !user ? (
        <LandingPage
          founders={founders}
          user={user}
          onNavigate={navigate}
          onOpenAuth={(mode, role = 'client') => setAuthModal({ mode, role })}
        />
      ) : (
        <div className="shell">
          <Sidebar
            page={page}
            user={user}
            onNavigate={navigate}
            profile={profile}
            founderCount={founders.length}
            draftCount={Object.keys(drafts).length}
            trackedCount={trackedCount}
            onOpenResume={() => setResumeOpen(true)}
            onLogout={handleLogout}
          />

          <main>
            <Header
              page={page}
              user={user}
              theme={theme}
              onToggleTheme={() => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))}
              onOpenResume={() => setResumeOpen(true)}
              onOpenOutbox={() => setOutboxOpen(true)}
            />

            <div className="content">
              {user.role === 'client' && (
                <div className="notice">
                  <span>✧</span>
                  <div>
                    <strong>Thoughtful outreach.</strong> Review your background details and edit every draft before sending.
                  </div>
                </div>
              )}

              {user.role === 'founder' && (page === 'founder-portal' || page === 'founder-inquiries') && (
                <FounderDashboardPage
                  user={user}
                  tab={page === 'founder-inquiries' ? 'inquiries' : 'profile'}
                  liveTick={liveInquiryTick}
                  onUserUpdated={handleUserUpdated}
                  onProfileSaved={savedProfile => {
                    setFounders(prev => {
                      const idx = prev.findIndex(f => f.id === savedProfile.id)
                      if (idx >= 0) {
                        const copy = [...prev]
                        copy[idx] = savedProfile
                        return copy
                      }
                      return [savedProfile, ...prev]
                    })
                  }}
                  onToast={showToast}
                />
              )}

              {user.role === 'client' && page === 'client-profile' && (
                <ClientProfilePage
                  user={user}
                  profile={profile}
                  profileConfirmed={profileConfirmed}
                  savedCount={saved.length}
                  draftCount={Object.keys(drafts).length}
                  sentCount={outboxEmails.length}
                  resumes={resumes}
                  onUserUpdated={handleUserUpdated}
                  onOpenResume={() => setResumeOpen(true)}
                  onEditBackground={() => navigate('profile')}
                  onActivateResume={handleActivateResume}
                  onDeleteResume={handleDeleteResume}
                  onToast={showToast}
                />
              )}

              {user.role === 'client' && page === 'profile' && (
                <BackgroundPage
                  profile={profile}
                  extractedProfile={extractedProfile}
                  profileConfirmed={profileConfirmed}
                  resumes={resumes}
                  onExtracted={(merged, newResume) => {
                    setExtractedProfile(merged)
                    setProfileConfirmed(false)
                    if (newResume) {
                      setResumes(prev => [newResume, ...prev.map(r => ({ ...r, isActive: false }))])
                    }
                  }}
                  onConfirmProfile={nextProfile => {
                    setProfile(nextProfile)
                    setExtractedProfile(null)
                    setProfileConfirmed(true)
                    setScores({})
                    showToast('Background confirmed and saved')
                    navigate('discover')
                  }}
                  onActivateResume={handleActivateResume}
                  onToast={showToast}
                />
              )}

              {page === 'discover' && (
                <DiscoverPage
                  founders={founders}
                  profile={profile}
                  profileConfirmed={profileConfirmed}
                  saved={saved}
                  drafts={drafts}
                  scores={scores}
                  onSetScores={setScores}
                  onToggleSave={handleToggleSave}
                  onViewFounder={id => {
                    setCurrentFounderId(id)
                    navigate('founder')
                  }}
                  onCompose={id => {
                    if (user.role === 'founder') {
                      showToast('Switch to a Client account to send outreach drafts.')
                      return
                    }
                    setComposeFounderId(id)
                  }}
                  onNavigate={navigate}
                  onToast={showToast}
                />
              )}

              {page === 'founder' && (
                <FounderDetailPage
                  founder={currentFounder}
                  profile={profile}
                  scores={scores}
                  saved={saved}
                  drafts={drafts}
                  onBack={() => navigate('discover')}
                  onToggleSave={handleToggleSave}
                  onCompose={id => {
                    if (user.role === 'founder') {
                      showToast('Switch to a Client account to send outreach drafts.')
                      return
                    }
                    setComposeFounderId(id)
                  }}
                  onNavigate={navigate}
                  onToast={showToast}
                />
              )}

              {user.role === 'client' && page === 'drafts' && (
                <DraftsPage
                  founders={founders}
                  drafts={drafts}
                  onCompose={id => setComposeFounderId(id)}
                  onNavigate={navigate}
                />
              )}

              {user.role === 'client' && page === 'pipeline' && (
                <PipelinePage
                  founders={founders}
                  saved={saved}
                  drafts={drafts}
                  notes={notes}
                  outboxEmails={outboxEmails}
                  liveConnected={liveConnected}
                  onMoveStage={handleMoveStage}
                  onEditTrack={id => setTrackFounderId(id)}
                  onOpenOutbox={() => setOutboxOpen(true)}
                  onNavigate={navigate}
                />
              )}
            </div>
          </main>
        </div>
      )}

      {authModal && (
        <AuthModal
          initialMode={authModal.mode}
          initialRole={authModal.role}
          onSuccess={async nextUser => {
            setUser(nextUser)
            setAuthModal(null)
            try {
              await loadForUser(nextUser)
              showToast(`Welcome, ${nextUser.fullName}`)
            } catch (err) {
              showToast(err.message)
            }
          }}
          onClose={() => setAuthModal(null)}
          onToast={showToast}
        />
      )}

      {resumeOpen && (
        <ResumeModal
          profile={profile}
          onExtracted={(merged, newResume) => {
            setExtractedProfile(merged)
            setProfileConfirmed(false)
            if (newResume) {
              setResumes(prev => [newResume, ...prev.map(r => ({ ...r, isActive: false }))])
            }
            setResumeOpen(false)
            navigate('profile')
          }}
          onClose={() => setResumeOpen(false)}
          onToast={showToast}
        />
      )}

      {composeFounder && (
        <ComposeModal
          founder={composeFounder}
          user={user}
          profile={profile}
          savedDraft={drafts[composeFounder.id]}
          onClose={() => setComposeFounderId('')}
          onSaveDraft={(id, draft) => setDrafts(prev => ({ ...prev, [id]: draft }))}
          onApproveDraft={id =>
            setDrafts(prev => ({ ...prev, [id]: { ...prev[id], status: 'Approved' } }))
          }
          onSent={(id, message) => {
            setDrafts(prev => ({ ...prev, [id]: { ...prev[id], status: 'Sent' } }))
            setComposeFounderId('')
            navigate('pipeline')
            showToast(message)
          }}
          onDeleteDraft={id => {
            setDrafts(prev => {
              const next = { ...prev }
              delete next[id]
              return next
            })
            setComposeFounderId('')
          }}
          onToast={showToast}
        />
      )}

      {trackFounder && (
        <TrackerModal
          founder={trackFounder}
          drafts={drafts}
          notes={notes}
          onSave={(id, nextNote) => {
            setNotes(prev => ({ ...prev, [id]: nextNote }))
            if (drafts[id]) {
              setDrafts(prev => ({ ...prev, [id]: { ...prev[id], status: nextNote.stage } }))
            }
            setTrackFounderId('')
            showToast('Tracker updated')
          }}
          onClose={() => setTrackFounderId('')}
        />
      )}

      {outboxOpen && (
        <OutboxModal
          initialMessages={outboxEmails}
          onMessagesLoaded={setOutboxEmails}
          onClose={() => setOutboxOpen(false)}
          onToast={showToast}
        />
      )}

      <ToastContainer
        position="bottom-right"
        autoClose={3500}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme={theme}
      />
    </>
  )
}
