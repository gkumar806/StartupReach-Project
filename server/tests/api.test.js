const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const data = require('../founders.json')
const { createApp } = require('../index')
const liveEvents = require('../liveEvents')
const { resetModelCooldowns } = require('../gemini')

function createMockDb() {
  const users = new Map()
  const founders = [...data]
  const workspaces = new Map()
  const outbox = []
  const resumes = []
  let seq = 1

  const serialize = u => ({
    id: String(u._id),
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    avatarUrl: u.avatarUrl || '',
    founderProfileId: u.founderProfileId || ''
  })

  return {
    async isDbConnected() {
      return true
    },
    async getFounders() {
      return founders
    },
    async findUserByEmail(email) {
      return users.get(String(email).toLowerCase().trim()) || null
    },
    async findUserById(id) {
      for (const u of users.values()) {
        if (String(u._id) === String(id)) return serialize(u)
      }
      return null
    },
    async createUser({ fullName, email, passwordHash, role = 'client' }) {
      const id = String(seq++)
      const user = {
        _id: id,
        fullName,
        email: email.toLowerCase(),
        passwordHash,
        role,
        avatarUrl: '',
        founderProfileId: ''
      }
      users.set(user.email, user)
      if (role === 'client') {
        workspaces.set(id, { profile: {}, profileConfirmed: false, drafts: {}, saved: [], notes: {} })
      }
      return serialize(user)
    },
    async touchUserLogin(userId) {
      for (const u of users.values()) {
        if (String(u._id) === String(userId)) return serialize(u)
      }
      return null
    },
    async updateUserAccount(userId, { fullName, avatarUrl }) {
      for (const u of users.values()) {
        if (String(u._id) === String(userId)) {
          if (typeof fullName === 'string' && fullName.trim()) u.fullName = fullName.trim()
          if (avatarUrl !== undefined) u.avatarUrl = avatarUrl
          if (u.role === 'founder' && avatarUrl !== undefined) {
            const f = founders.find(item => String(item.ownerUserId) === String(userId))
            if (f) f.image = avatarUrl
          }
          return serialize(u)
        }
      }
      return null
    },
    async saveResumeDocument({ userId, originalFilename, mimeType, fileSizeBytes, fileData, parsedProfile }) {
      for (const r of resumes) {
        if (r.userId === userId) r.isActive = false
      }
      const doc = {
        id: String(seq++),
        userId,
        originalFilename,
        mimeType,
        fileSizeBytes,
        fileData,
        parsedProfile,
        isActive: true,
        uploadedAt: new Date().toISOString()
      }
      resumes.unshift(doc)
      const { fileData: _fd, userId: _uid, ...clean } = doc
      return clean
    },
    async listResumeDocuments(userId) {
      return resumes.filter(r => r.userId === userId).map(({ fileData: _fd, userId: _uid, ...clean }) => clean)
    },
    async getResumeDocumentFile(resumeId, userId) {
      return resumes.find(r => r.id === resumeId && r.userId === userId) || null
    },
    async activateResumeDocument(resumeId, userId) {
      const target = resumes.find(r => r.id === resumeId && r.userId === userId)
      if (!target) return null
      for (const r of resumes) {
        if (r.userId === userId) r.isActive = r.id === resumeId
      }
      const { fileData: _fd, userId: _uid, ...clean } = target
      return clean
    },
    async deleteResumeDocument(resumeId, userId) {
      const idx = resumes.findIndex(r => r.id === resumeId && r.userId === userId)
      if (idx === -1) return false
      resumes.splice(idx, 1)
      return true
    },
    async getFounderByOwner(userId) {
      return founders.find(f => String(f.ownerUserId) === String(userId)) || null
    },
    async upsertFounderProfile(userId, payload) {
      const existingIdx = founders.findIndex(f => String(f.ownerUserId) === String(userId))
      const id = existingIdx >= 0 ? founders[existingIdx].id : `founder-${userId}`
      let ownerAvatar = ''
      for (const u of users.values()) {
        if (String(u._id) === String(userId)) ownerAvatar = u.avatarUrl || ''
      }
      const record = {
        id,
        ownerUserId: userId,
        ...payload,
        color: 'lavender',
        image: existingIdx >= 0 ? (founders[existingIdx].image || ownerAvatar) : ownerAvatar
      }
      if (existingIdx >= 0) founders[existingIdx] = record
      else founders.unshift(record)
      for (const u of users.values()) {
        if (String(u._id) === String(userId)) u.founderProfileId = id
      }
      return record
    },
    async getFounderInquiries(userId, email) {
      const f = await this.getFounderByOwner(userId)
      return outbox.filter(m => (f && m.founderId === f.id) || m.to === String(email).toLowerCase())
    },
    async getFounderInquiryById(inquiryId, userId, email) {
      const m = outbox.find(item => item.id === inquiryId)
      if (!m) return null
      const f = await this.getFounderByOwner(userId)
      const ok = (f && m.founderId === f.id) || m.to === String(email).toLowerCase()
      if (!ok) return null
      return {
        id: m.id,
        userId: m.userId,
        clientEmail: m.senderEmail,
        clientName: m.senderName,
        founderId: m.founderId,
        subject: m.subject
      }
    },
    async addFounderReply({ inquiryId, reply }) {
      const m = outbox.find(item => item.id === inquiryId)
      if (!m) return null
      const now = new Date().toISOString()
      m.replies = [...(m.replies || []), reply]
      m.lastEventAt = now
      m.events = [...(m.events || []), { type: 'replied', detail: `Reply from ${reply.senderName}`, at: now }]
      if (m.founderId && m.userId) {
        const ws = workspaces.get(m.userId)
        if (ws?.drafts?.[m.founderId]) ws.drafts[m.founderId].status = 'Replied'
      }
      return {
        id: m.id,
        userId: m.userId,
        founderId: m.founderId || '',
        founderName: m.founderName || '',
        company: m.company || '',
        subject: m.subject,
        lastEventAt: m.lastEventAt,
        events: m.events,
        replies: m.replies
      }
    },
    async markEmailOpened({ trackingId, inquiryId, detail = 'Email opened' }) {
      const m = outbox.find(item => (trackingId ? item.trackingId === trackingId : item.id === inquiryId))
      if (!m) return null
      const now = new Date().toISOString()
      m.openCount = (m.openCount || 0) + 1
      m.openedAt = m.openedAt || now
      m.lastEventAt = now
      m.events = [...(m.events || []), { type: 'opened', detail, at: now }]
      return {
        id: m.id,
        userId: m.userId,
        founderId: m.founderId || '',
        founderName: m.founderName || '',
        company: m.company || '',
        to: m.to,
        subject: m.subject,
        openCount: m.openCount,
        openedAt: m.openedAt,
        lastEventAt: m.lastEventAt,
        events: m.events
      }
    },
    async findFounderOwnerUserId() {
      return null
    },
    async loadWorkspace(userId) {
      return workspaces.get(userId) || { profile: {}, profileConfirmed: false, drafts: {}, saved: [], notes: {} }
    },
    async saveWorkspace(userId, state) {
      workspaces.set(userId, state)
      return { saved: true }
    },
    async recordOutboxEmail(entry) {
      const saved = {
        id: String(seq++),
        openCount: 0,
        openedAt: null,
        lastEventAt: new Date().toISOString(),
        events: [],
        replies: [],
        ...entry,
        createdAt: new Date().toISOString()
      }
      outbox.unshift(saved)
      return saved
    },
    async getOutboxEmails(userId) {
      return outbox.filter(item => item.userId === userId)
    }
  }
}

async function withServer(db, fn) {
  const app = createApp({ db })
  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`
  try {
    await fn(baseUrl)
  } finally {
    liveEvents.closeAll()
    await new Promise(resolve => server.close(resolve))
  }
}

function extractCookies(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : []
  return raw.map(c => c.split(';')[0]).join('; ')
}

test('dataset has unique founders, unique images, sources, and no email addresses', () => {
  assert.equal(new Set(data.map(f => f.id)).size, data.length)
  assert.equal(new Set(data.map(f => f.image)).size, data.length)
  assert.ok(data.every(f => f.name && f.company && f.source.startsWith('https://') && f.tags.length && f.image))
  assert.ok(data.every(f => !JSON.stringify(f).includes('@')))
  const hashes = new Set(
    data.map(f =>
      crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(__dirname, '..', f.image.slice(1))))
        .digest('hex')
    )
  )
  assert.equal(hashes.size, data.length)
})

test('client & founder email auth, role isolation, workspace persistence, and founder portal work end-to-end', async () => {
  const prevGemini = process.env.GEMINI_API_KEY
  const prevSmtp = process.env.SMTP_HOST
  delete process.env.GEMINI_API_KEY
  delete process.env.SMTP_HOST

  try {
    await withServer(createMockDb(), async baseUrl => {
      const home = await fetch(`${baseUrl}/`)
      assert.equal(home.status, 200)
      assert.ok((await home.text()).includes('id="root"'))

      assert.equal((await fetch(`${baseUrl}/api/workspace`)).status, 401)

      // 1. Register & login as Client
      const clientReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Abhishek Kumar',
          email: 'client@example.com',
          password: 'password123',
          role: 'client'
        })
      })
      assert.equal(clientReg.status, 201)
      const clientCookie = extractCookies(clientReg)
      assert.ok(clientCookie.includes('sr_token='))

      // Client cannot login under Founder tab or access Founder Portal
      const wrongTabLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'client@example.com', password: 'password123', role: 'founder' })
      })
      assert.equal(wrongTabLogin.status, 403)
      assert.equal((await fetch(`${baseUrl}/api/founder-portal/profile`, { headers: { Cookie: clientCookie } })).status, 403)

      // Client saves & retrieves workspace
      const saveWs = await fetch(`${baseUrl}/api/workspace`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: clientCookie },
        body: JSON.stringify({
          state: { profile: { name: 'Abhishek' }, profileConfirmed: true, drafts: {}, saved: ['bolna'], notes: {} }
        })
      })
      assert.equal(saveWs.status, 200)
      const loadWs = await fetch(`${baseUrl}/api/workspace`, { headers: { Cookie: clientCookie } })
      assert.deepEqual((await loadWs.json()).state.saved, ['bolna'])

      // 2. Register & login as Founder
      const founderReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Priya Nair',
          email: 'priya@startup.in',
          password: 'password123',
          role: 'founder'
        })
      })
      assert.equal(founderReg.status, 201)
      const founderCookie = extractCookies(founderReg)

      // Founder cannot access Client workspace
      assert.equal((await fetch(`${baseUrl}/api/workspace`, { headers: { Cookie: founderCookie } })).status, 403)

      // Founder publishes profile and retrieves it in directory
      const pubRes = await fetch(`${baseUrl}/api/founder-portal/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: founderCookie },
        body: JSON.stringify({
          name: 'Priya Nair',
          role: 'Founder & CEO',
          company: 'Vayu AI',
          sector: 'AI / ML',
          location: 'Bengaluru',
          description: 'Multimodal voice assistants for Indian SMBs.',
          background: 'Ex-ML Lead, IIT Madras alum.',
          tags: 'AI, voice, SMB'
        })
      })
      assert.equal(pubRes.status, 200)
      const pubData = await pubRes.json()
      assert.equal(pubData.profile.company, 'Vayu AI')

      const dirRes = await fetch(`${baseUrl}/api/founders`)
      const dirList = (await dirRes.json()).founders
      assert.ok(dirList.some(f => f.company === 'Vayu AI'))

      const inqRes = await fetch(`${baseUrl}/api/founder-portal/inquiries`, {
        headers: { Cookie: founderCookie }
      })
      assert.equal(inqRes.status, 200)
      assert.deepEqual((await inqRes.json()).inquiries, [])
    })
  } finally {
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini
    if (prevSmtp !== undefined) process.env.SMTP_HOST = prevSmtp
  }
})

test('cofounder reply flow delivers to client outbox and updates tracker status to Replied', async () => {
  const prevSmtp = process.env.SMTP_HOST
  delete process.env.SMTP_HOST
  const db = createMockDb()

  try {
    await withServer(db, async baseUrl => {
      const clientReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Abhishek Kumar',
          email: 'client@example.com',
          password: 'password123',
          role: 'client'
        })
      })
      const clientCookie = extractCookies(clientReg)

      const founderReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Priya Nair',
          email: 'priya@startup.in',
          password: 'password123',
          role: 'founder'
        })
      })
      const founderCookie = extractCookies(founderReg)

      const pubRes = await fetch(`${baseUrl}/api/founder-portal/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: founderCookie },
        body: JSON.stringify({
          name: 'Priya Nair',
          role: 'Co-founder & CEO',
          company: 'Vayu AI',
          sector: 'AI / ML',
          location: 'Bengaluru',
          description: 'Voice AI for SMBs.',
          background: 'IIT Madras.'
        })
      })
      const founderProfile = (await pubRes.json()).profile

      const clientMe = (await (await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: clientCookie } })).json()).user
      await fetch(`${baseUrl}/api/workspace`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: clientCookie },
        body: JSON.stringify({
          state: {
            profile: { name: 'Abhishek Kumar' },
            profileConfirmed: true,
            drafts: { [founderProfile.id]: { subject: 'Hello Vayu', body: 'Hi Priya', status: 'Sent' } },
            saved: [founderProfile.id],
            notes: {}
          }
        })
      })

      const inquiry = await db.recordOutboxEmail({
        userId: clientMe.id,
        senderName: clientMe.fullName,
        senderEmail: clientMe.email,
        to: 'priya@startup.in',
        from: 'sender@startupreach.app',
        subject: 'Hello Vayu',
        body: 'Hi Priya, loved what Vayu AI is building.',
        founderId: founderProfile.id,
        founderName: founderProfile.name,
        company: founderProfile.company,
        status: 'sent',
        replies: []
      })

      const inqList = (await (await fetch(`${baseUrl}/api/founder-portal/inquiries`, { headers: { Cookie: founderCookie } })).json()).inquiries
      assert.equal(inqList.length, 1)

      const replyRes = await fetch(`${baseUrl}/api/founder-portal/inquiries/${inquiry.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: founderCookie },
        body: JSON.stringify({ body: 'Thanks Abhishek! Happy to chat this week.' })
      })
      assert.equal(replyRes.status, 200)
      const replyData = await replyRes.json()
      assert.equal(replyData.replies.length, 1)
      assert.equal(replyData.replies[0].senderName, 'Priya Nair')

      const clientOutbox = (await (await fetch(`${baseUrl}/api/outbox`, { headers: { Cookie: clientCookie } })).json()).messages
      assert.equal(clientOutbox[0].replies.length, 1)
      assert.equal(clientOutbox[0].replies[0].body, 'Thanks Abhishek! Happy to chat this week.')

      const ws = (await (await fetch(`${baseUrl}/api/workspace`, { headers: { Cookie: clientCookie } })).json()).state
      assert.equal(ws.drafts[founderProfile.id].status, 'Replied')
    })
  } finally {
    if (prevSmtp !== undefined) process.env.SMTP_HOST = prevSmtp
  }
})

test('live SSE stream and open-pixel tracking push real-time open and reply events', async () => {
  const prevSmtp = process.env.SMTP_HOST
  delete process.env.SMTP_HOST
  const db = createMockDb()

  try {
    await withServer(db, async baseUrl => {
      assert.equal((await fetch(`${baseUrl}/api/events/stream`)).status, 401)

      const clientReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Abhishek Kumar',
          email: 'client.live@example.com',
          password: 'password123',
          role: 'client'
        })
      })
      const clientCookie = extractCookies(clientReg)
      const clientUser = (await clientReg.json()).user

      const founderReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Priya Nair',
          email: 'priya.live@startup.in',
          password: 'password123',
          role: 'founder'
        })
      })
      const founderCookie = extractCookies(founderReg)

      const inquiry = await db.recordOutboxEmail({
        userId: clientUser.id,
        senderName: clientUser.fullName,
        senderEmail: clientUser.email,
        to: 'priya.live@startup.in',
        from: 'sender@startupreach.app',
        subject: 'Live Tracking Test',
        body: 'Hello!',
        trackingId: 'track-live-123',
        status: 'sent'
      })

      const controller = new AbortController()
      const sseRes = await fetch(`${baseUrl}/api/events/stream`, {
        headers: { Cookie: clientCookie },
        signal: controller.signal
      })
      assert.equal(sseRes.status, 200)
      assert.ok(sseRes.headers.get('content-type').includes('text/event-stream'))

      const reader = sseRes.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      const readUntil = async marker => {
        while (!buffer.includes(marker)) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
        }
        assert.ok(buffer.includes(marker), `Expected SSE stream to include "${marker}"`)
      }

      await readUntil('event: connected')

      const pixelRes = await fetch(`${baseUrl}/api/track/open/track-live-123.gif`)
      assert.equal(pixelRes.status, 200)
      assert.equal(pixelRes.headers.get('content-type'), 'image/gif')
      await readUntil('event: email_opened')

      const replyRes = await fetch(`${baseUrl}/api/founder-portal/inquiries/${inquiry.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: founderCookie },
        body: JSON.stringify({ body: 'Got it, thanks!' })
      })
      assert.equal(replyRes.status, 200)
      await readUntil('event: founder_replied')

      controller.abort()
    })
  } finally {
    if (prevSmtp !== undefined) process.env.SMTP_HOST = prevSmtp
  }
})

test('authenticated Gemini endpoints work end-to-end when GEMINI_API_KEY is configured', async () => {
  const prevKey = process.env.GEMINI_API_KEY
  const prevFetch = global.fetch
  process.env.GEMINI_API_KEY = 'test-gemini-key'

  global.fetch = async (url, options) => {
    const u = String(url)
    if (u.includes('generativelanguage.googleapis.com') && u.includes(':embedContent')) {
      return new Response(JSON.stringify({ embedding: { values: [0.6, 0.8, 0] } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }
    if (u.includes('generativelanguage.googleapis.com') && u.includes(':generateContent')) {
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ subject: 'Intro from Abhishek', body: 'Hi Maitreya, loved Bolna AI.' }) }]
              }
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }
    return prevFetch(url, options)
  }

  try {
    await withServer(createMockDb(), async baseUrl => {
      const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'Abhishek Kumar', email: 'abhishek@example.com', password: 'password123', role: 'client' })
      })
      const cookie = extractCookies(regRes)

      const matchRes = await fetch(`${baseUrl}/api/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ profile: 'Voice AI engineering' })
      })
      assert.equal(matchRes.status, 200)
      assert.equal(Object.keys((await matchRes.json()).scores).length, data.length)

      const draftRes = await fetch(`${baseUrl}/api/draft`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ id: data[0].id, tone: 'Natural', topic: 'Voice AI', profile: { name: 'Abhishek' } })
      })
      assert.equal(draftRes.status, 200)
      assert.equal((await draftRes.json()).subject, 'Intro from Abhishek')
    })
  } finally {
    global.fetch = prevFetch
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = prevKey
  }
})

test('Gemini failover automatically shifts to alternate model when primary returns 503 high demand', async () => {
  const prevKey = process.env.GEMINI_API_KEY
  const prevModel = process.env.GEMINI_MODEL
  const prevFallbacks = process.env.GEMINI_FALLBACK_MODELS
  const prevFetch = global.fetch

  resetModelCooldowns()
  process.env.GEMINI_API_KEY = 'test-gemini-key'
  process.env.GEMINI_MODEL = 'gemini-3.5-flash-lite'
  process.env.GEMINI_FALLBACK_MODELS = 'gemini-3.5-flash,gemini-3.6-flash'

  const calledModels = []
  global.fetch = async (url, options) => {
    const u = String(url)
    if (u.includes('gemini-3.5-flash-lite:generateContent')) {
      calledModels.push('gemini-3.5-flash-lite')
      return new Response(JSON.stringify({ error: { code: 503, message: 'This model is currently experiencing high demand.' } }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      })
    }
    if (u.includes('gemini-3.5-flash:generateContent')) {
      calledModels.push('gemini-3.5-flash')
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ subject: 'Failover draft ok', body: 'Hi Maitreya, generated via backup model.' }) }]
              }
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }
    return prevFetch(url, options)
  }

  try {
    await withServer(createMockDb(), async baseUrl => {
      const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'Abhishek Kumar', email: 'abhishek.failover@example.com', password: 'password123', role: 'client' })
      })
      const cookie = extractCookies(regRes)

      const draftRes = await fetch(`${baseUrl}/api/draft`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ id: data[0].id, tone: 'Natural', topic: 'Voice AI', profile: { name: 'Abhishek' } })
      })
      assert.equal(draftRes.status, 200)
      assert.equal((await draftRes.json()).subject, 'Failover draft ok')
      assert.deepEqual(calledModels, ['gemini-3.5-flash-lite', 'gemini-3.5-flash'])
    })
  } finally {
    resetModelCooldowns()
    global.fetch = prevFetch
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = prevKey
    if (prevModel === undefined) delete process.env.GEMINI_MODEL
    else process.env.GEMINI_MODEL = prevModel
    if (prevFallbacks === undefined) delete process.env.GEMINI_FALLBACK_MODELS
    else process.env.GEMINI_FALLBACK_MODELS = prevFallbacks
  }
})

test('client resume store/history and client + founder profile image uploads work end-to-end', async () => {
  const db = createMockDb()
  const tinyPngDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

  await withServer(db, async baseUrl => {
    const clientReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Abhishek Kumar',
        email: 'client.resume@example.com',
        password: 'password123',
        role: 'client'
      })
    })
    const clientCookie = extractCookies(clientReg)
    const clientUser = (await clientReg.json()).user

    const founderReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Priya Nair',
        email: 'priya.img@startup.in',
        password: 'password123',
        role: 'founder'
      })
    })
    const founderCookie = extractCookies(founderReg)

    // Founder publishes profile, then uploads avatar -> syncs to directory image
    await fetch(`${baseUrl}/api/founder-portal/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: founderCookie },
      body: JSON.stringify({
        name: 'Priya Nair',
        role: 'CEO',
        company: 'Vayu AI',
        sector: 'AI / ML',
        location: 'Bengaluru',
        description: 'Voice AI',
        background: 'IIT Madras'
      })
    })

    const badImg = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: founderCookie },
      body: JSON.stringify({ avatarDataUrl: 'data:text/plain;base64,SGVsbG8=' })
    })
    assert.equal(badImg.status, 400)

    const founderImgRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: founderCookie },
      body: JSON.stringify({ avatarDataUrl: tinyPngDataUrl })
    })
    assert.equal(founderImgRes.status, 200)
    assert.equal((await founderImgRes.json()).user.avatarUrl, tinyPngDataUrl)

    const dirFounders = (await (await fetch(`${baseUrl}/api/founders`)).json()).founders
    assert.equal(dirFounders.find(f => f.company === 'Vayu AI').image, tinyPngDataUrl)

    // Client updates name & image
    const clientImgRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: clientCookie },
      body: JSON.stringify({ fullName: 'Abhishek K.', avatarDataUrl: tinyPngDataUrl })
    })
    assert.equal(clientImgRes.status, 200)
    const updatedClient = (await clientImgRes.json()).user
    assert.equal(updatedClient.fullName, 'Abhishek K.')
    assert.equal(updatedClient.avatarUrl, tinyPngDataUrl)

    // Client resume store & history lifecycle
    const r1 = await db.saveResumeDocument({
      userId: clientUser.id,
      originalFilename: 'v1.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 9,
      fileData: Buffer.from('%PDF-1.4\n'),
      parsedProfile: { name: 'Abhishek V1', skills: 'React' }
    })
    const r2 = await db.saveResumeDocument({
      userId: clientUser.id,
      originalFilename: 'v2.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 9,
      fileData: Buffer.from('%PDF-1.5\n'),
      parsedProfile: { name: 'Abhishek V2', skills: 'React, Node.js' }
    })

    // Founder cannot access client resumes
    assert.equal((await fetch(`${baseUrl}/api/resumes`, { headers: { Cookie: founderCookie } })).status, 403)

    const listRes = await fetch(`${baseUrl}/api/resumes`, { headers: { Cookie: clientCookie } })
    assert.equal(listRes.status, 200)
    const listBody = await listRes.json()
    assert.equal(listBody.resumes.length, 2)
    assert.equal(listBody.resumes[0].id, r2.id)
    assert.equal(listBody.resumes[0].isActive, true)

    const dlRes = await fetch(`${baseUrl}/api/resumes/${r1.id}/download`, { headers: { Cookie: clientCookie } })
    assert.equal(dlRes.status, 200)
    assert.ok((await dlRes.text()).startsWith('%PDF-1.4'))

    const actRes = await fetch(`${baseUrl}/api/resumes/${r1.id}/activate`, {
      method: 'POST',
      headers: { Cookie: clientCookie }
    })
    assert.equal(actRes.status, 200)
    assert.equal((await actRes.json()).resume.isActive, true)

    const delRes = await fetch(`${baseUrl}/api/resumes/${r2.id}`, {
      method: 'DELETE',
      headers: { Cookie: clientCookie }
    })
    assert.equal(delRes.status, 200)
    const afterDel = (await (await fetch(`${baseUrl}/api/resumes`, { headers: { Cookie: clientCookie } })).json()).resumes
    assert.equal(afterDel.length, 1)

    // Consolidated /api/bootstrap returns unauthenticated founders or full authenticated client bundle
    const anonBoot = await (await fetch(`${baseUrl}/api/bootstrap`)).json()
    assert.equal(anonBoot.user, null)
    assert.equal(anonBoot.founders.length, data.length + 1)

    const clientBoot = await (await fetch(`${baseUrl}/api/bootstrap`, { headers: { Cookie: clientCookie } })).json()
    assert.equal(clientBoot.user.email, 'client.resume@example.com')
    assert.equal(clientBoot.founders.length, data.length + 1)
    assert.equal(clientBoot.resumes.length, 1)
    assert.ok(clientBoot.state)
  })
})
