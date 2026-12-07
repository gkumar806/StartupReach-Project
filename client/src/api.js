export const STAGES = ['Saved', 'Draft', 'Approved', 'Sent', 'Replied', 'Follow-up', 'Closed']

export const TONES = [
  ['Natural', '✨'],
  ['Curious', '🧐'],
  ['Friendly', '😊'],
  ['Professional', '💼'],
  ['Confident', '💪']
]

export async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const err = new Error(data.error || 'Request failed')
    err.status = response.status
    throw err
  }
  return data
}

export function fileToBase64(file) {
  return file.arrayBuffer().then(buf => {
    const bytes = new Uint8Array(buf)
    let binary = ''
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
    return btoa(binary)
  })
}

export const initials = name =>
  String(name || '')
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

export const wordCount = text => String(text || '').trim().split(/\s+/).filter(Boolean).length

export const todayIso = () => new Date().toISOString().slice(0, 10)

export const isOverdue = dateStr => Boolean(dateStr && dateStr < todayIso())

export function formatShortDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  return Number.isNaN(d.getTime())
    ? dateStr
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function getFounderStage(id, drafts, notes) {
  return drafts[id]?.status || notes[id]?.stage || 'Saved'
}

export function matchTopicReason(founder, profile) {
  const text = `${profile.skills || ''} ${profile.projects || ''} ${profile.interests || ''} ${profile.goal || ''} ${profile.experience || ''} ${profile.headline || ''}`
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  const hits = (founder.tags || []).filter(tag => text.includes(tag.toLowerCase()))
  return {
    score: hits.length,
    reason: hits.length ? `Topic overlap: ${hits.join(', ')}` : 'Explore their work'
  }
}

export function readTheme() {
  try {
    return localStorage.getItem('sr-theme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}
