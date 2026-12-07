const crypto = require('crypto')
const express = require('express')
const { requireAuth } = require('../auth')
const { createSmtpTransport } = require('../mailer')
const liveEvents = require('../liveEvents')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const escapeHtml = str =>
  String(str || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))

function getBaseUrl(req) {
  const configured = (process.env.APP_URL || '').trim().replace(/\/$/, '')
  if (configured) return configured
  return `${req.protocol}://${req.get('host')}`
}

function createOutreachRouter(db) {
  const router = express.Router()

  router.get('/outbox', requireAuth, async (req, res, next) => {
    try {
      const messages = await db.getOutboxEmails(req.user.id)
      res.json({ messages })
    } catch (err) {
      next(err)
    }
  })

  router.post('/send', requireAuth, async (req, res, next) => {
    try {
      const to = String(req.body?.to || '').trim().toLowerCase()
      const subject = typeof req.body?.subject === 'string' ? req.body.subject.replace(/[\r\n]/g, ' ').trim() : ''
      const body = typeof req.body?.body === 'string' ? req.body.body.trim() : ''

      if (!EMAIL_RE.test(to)) {
        return res.status(400).json({ error: 'Enter a valid recipient email address.' })
      }
      if (!subject || !body || subject.length > 200 || body.length > 10000) {
        return res.status(400).json({ error: 'Valid subject and body are required.' })
      }

      const transport = createSmtpTransport()
      if (!transport) {
        return res.status(503).json({
          error: 'SMTP is not configured. Add SMTP_HOST, SMTP_USER, and SMTP_PASS in .env to send live emails.'
        })
      }

      const from = (process.env.SMTP_FROM || process.env.SMTP_USER).trim()
      const founders = await db.getFounders()
      const founder = founders.find(f => f.id === req.body?.founderId)
      const trackingId = crypto.randomUUID()
      const pixelUrl = `${getBaseUrl(req)}/api/track/open/${trackingId}.gif`
      const htmlBody = `<div style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;color:#182230">${escapeHtml(body).replace(/\r?\n/g, '<br>')}</div><img src="${pixelUrl}" width="1" height="1" alt="" style="display:none" />`

      const info = await transport.sendMail({
        from,
        to,
        replyTo: req.user.email,
        subject,
        text: body,
        html: htmlBody
      })

      const now = new Date()
      const entry = await db.recordOutboxEmail({
        userId: req.user.id,
        senderName: req.user.fullName,
        senderEmail: req.user.email,
        to,
        from,
        subject,
        body,
        founderId: founder?.id || '',
        founderName: founder?.name || '',
        company: founder?.company || '',
        status: 'sent',
        messageId: info.messageId || '',
        trackingId,
        openCount: 0,
        openedAt: null,
        lastEventAt: now,
        events: [{ type: 'sent', detail: `Sent to ${to}`, at: now }]
      })

      liveEvents.emit(req.user.id, 'email_sent', entry)

      const founderOwnerId = await db.findFounderOwnerUserId(founder?.id, to)
      if (founderOwnerId) {
        liveEvents.emit(founderOwnerId, 'new_inquiry', entry)
      }

      res.json({
        message: `Email sent to ${to}`,
        entry
      })
    } catch (err) {
      next(err)
    }
  })

  return router
}

module.exports = createOutreachRouter
