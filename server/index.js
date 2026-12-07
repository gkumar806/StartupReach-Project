require('dotenv').config({ quiet: true })
const fs = require('fs')
const path = require('path')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const compression = require('compression')
const rateLimit = require('express-rate-limit')
const defaultDb = require('./db')
const createAuthRouter = require('./routes/auth')
const createFoundersRouter = require('./routes/founders')
const createWorkspaceRouter = require('./routes/workspace')
const createFounderPortalRouter = require('./routes/founderPortal')
const createResumesRouter = require('./routes/resumes')
const createBootstrapRouter = require('./routes/bootstrap')
const createAiRouter = require('./routes/ai')
const createOutreachRouter = require('./routes/outreach')
const createEventsRouter = require('./routes/events')

function createApp({ db = defaultDb } = {}) {
  const app = express()
  app.set('trust proxy', 1)

  app.use(helmet({ contentSecurityPolicy: false }))
  app.use(compression({ filter: (req, res) => !req.path.startsWith('/api/events') && compression.filter(req, res) }))
  app.use(cors({ origin: process.env.CORS_ORIGIN || true, credentials: true }))
  app.use(express.json({ limit: '8mb' }))

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false })
  const aiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false })

  app.get('/api/health', async (req, res) => {
    const dbConnected = await db.isDbConnected()
    res.status(dbConnected ? 200 : 503).json({
      ok: dbConnected,
      db: dbConnected ? 'connected' : 'disconnected',
      geminiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim() && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'),
      smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
    })
  })

  app.use('/api/auth', authLimiter, createAuthRouter(db))
  app.use('/api/bootstrap', createBootstrapRouter(db))
  app.use('/api/founders', createFoundersRouter(db))
  app.use('/api/workspace', createWorkspaceRouter(db))
  app.use('/api/founder-portal', createFounderPortalRouter(db))
  app.use('/api/resumes', createResumesRouter(db))
  app.use('/api', createEventsRouter(db))
  app.use('/api', aiLimiter, createAiRouter(db))
  app.use('/api', aiLimiter, createOutreachRouter(db))

  app.use('/assets', express.static(path.join(__dirname, 'assets'), {
    setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff')
  }))

  const clientDist = path.join(__dirname, '..', 'client', 'dist')
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist))
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/assets/')) return next()
      res.sendFile(path.join(clientDist, 'index.html'))
    })
  }

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' })
  })

  app.use((err, req, res, _next) => {
    const status = err.status || 500
    res.status(status).json({ error: err.message || 'Internal server error' })
  })

  return app
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000)
  const app = createApp()
  app.listen(port, '0.0.0.0', () => {
    console.log(`StartupReach server listening on port ${port}`)
    defaultDb.getFounders().catch(() => {})
  })
}

module.exports = { createApp }
