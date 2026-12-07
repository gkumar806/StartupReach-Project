const express = require('express')
const { requireAuth } = require('../auth')
const liveEvents = require('../liveEvents')

const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAPAAAAAAAAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==',
  'base64'
)

function createEventsRouter(db) {
  const router = express.Router()

  router.get('/events/stream', requireAuth, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders?.()

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, userId: req.user.id })}\n\n`)
    const unsubscribe = liveEvents.subscribe(req.user.id, res)
    const heartbeat = setInterval(() => {
      if (!res.destroyed) res.write(': ping\n\n')
    }, 25000)

    req.on('close', () => {
      clearInterval(heartbeat)
      unsubscribe()
    })
  })

  router.get('/track/open/:trackingFile', async (req, res) => {
    const trackingId = String(req.params.trackingFile || '').replace(/\.gif$/i, '').trim()
    if (trackingId) {
      try {
        const updated = await db.markEmailOpened({ trackingId, detail: 'Opened via email client' })
        if (updated?.userId) {
          liveEvents.emit(updated.userId, 'email_opened', updated)
        }
      } catch {
        // Always serve the 1x1 pixel even if tracking write fails
      }
    }
    res.setHeader('Content-Type', 'image/gif')
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private')
    res.end(TRANSPARENT_GIF)
  })

  return router
}

module.exports = createEventsRouter
