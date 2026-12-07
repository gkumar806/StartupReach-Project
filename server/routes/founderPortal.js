const express = require('express')
const { requireAuth, requireRole } = require('../auth')
const { createSmtpTransport } = require('../mailer')
const liveEvents = require('../liveEvents')

const SECTORS = ['AI / ML', 'SaaS', 'Fintech', 'Consumer']

function createFounderPortalRouter(db) {
  const router = express.Router()

  router.get('/profile', requireAuth, requireRole('founder'), async (req, res, next) => {
    try {
      const profile = await db.getFounderByOwner(req.user.id)
      res.json({ profile: profile || null })
    } catch (err) {
      next(err)
    }
  })

  router.put('/profile', requireAuth, requireRole('founder'), async (req, res, next) => {
    try {
      const name = String(req.body?.name || req.user.fullName || '').trim().slice(0, 120)
      const role = String(req.body?.role || '').trim().slice(0, 120)
      const company = String(req.body?.company || '').trim().slice(0, 120)
      const sector = SECTORS.includes(req.body?.sector) ? req.body.sector : 'AI / ML'
      const location = String(req.body?.location || '').trim().slice(0, 80)
      const description = String(req.body?.description || '').trim().slice(0, 500)
      const background = String(req.body?.background || '').trim().slice(0, 1000)
      const website = String(req.body?.website || '').trim().slice(0, 300)
      const source = String(req.body?.source || website || 'https://startupreach.app').trim().slice(0, 300)
      const tagsRaw = Array.isArray(req.body?.tags)
        ? req.body.tags
        : String(req.body?.tags || '').split(',')
      const tags = tagsRaw.map(t => String(t).trim()).filter(Boolean).slice(0, 8)

      if (!name || !role || !company || !location || !description || !background) {
        return res.status(400).json({
          error: 'Name, role, company, location, company description, and founder background are required.'
        })
      }

      const socials = {}
      if (req.body?.linkedin) socials.LinkedIn = String(req.body.linkedin).trim().slice(0, 300)
      if (req.body?.x) socials.X = String(req.body.x).trim().slice(0, 300)

      const saved = await db.upsertFounderProfile(req.user.id, {
        name,
        role,
        company,
        sector,
        location,
        description,
        background,
        tags: tags.length ? tags : [sector.toLowerCase()],
        source,
        website,
        socials: Object.keys(socials).length ? socials : undefined
      })

      res.json({ profile: saved })
    } catch (err) {
      next(err)
    }
  })

  router.get('/inquiries', requireAuth, requireRole('founder'), async (req, res, next) => {
    try {
      const inquiries = await db.getFounderInquiries(req.user.id, req.user.email)
      res.json({ inquiries })
    } catch (err) {
      next(err)
    }
  })

  router.post('/inquiries/:inquiryId/read', requireAuth, requireRole('founder'), async (req, res, next) => {
    try {
      const inquiry = await db.getFounderInquiryById(req.params.inquiryId, req.user.id, req.user.email)
      if (!inquiry) {
        return res.status(404).json({ error: 'Inquiry not found.' })
      }
      const updated = await db.markEmailOpened({
        inquiryId: inquiry.id,
        detail: `Viewed by ${req.user.fullName}`
      })
      if (updated?.userId) {
        liveEvents.emit(updated.userId, 'email_opened', updated)
      }
      res.json({ inquiry: updated })
    } catch (err) {
      next(err)
    }
  })

  router.post('/inquiries/:inquiryId/reply', requireAuth, requireRole('founder'), async (req, res, next) => {
    try {
      const body = typeof req.body?.body === 'string' ? req.body.body.trim() : ''
      if (!body || body.length > 10000) {
        return res.status(400).json({ error: 'Reply message is required.' })
      }

      const inquiry = await db.getFounderInquiryById(req.params.inquiryId, req.user.id, req.user.email)
      if (!inquiry) {
        return res.status(404).json({ error: 'Inquiry not found.' })
      }
      if (!inquiry.clientEmail) {
        return res.status(400).json({ error: 'Client email address is unavailable for this inquiry.' })
      }

      const founderProfile = await db.getFounderByOwner(req.user.id)
      const senderName = founderProfile?.name || req.user.fullName
      const subject = typeof req.body?.subject === 'string' && req.body.subject.trim()
        ? req.body.subject.replace(/[\r\n]/g, ' ').trim().slice(0, 200)
        : (inquiry.subject.startsWith('Re:') ? inquiry.subject : `Re: ${inquiry.subject}`).slice(0, 200)

      let delivery = 'in-app'
      let messageId = ''
      const transport = createSmtpTransport()
      if (transport) {
        const from = (process.env.SMTP_FROM || process.env.SMTP_USER).trim()
        const info = await transport.sendMail({
          from,
          to: inquiry.clientEmail,
          replyTo: req.user.email,
          subject,
          text: body
        })
        delivery = 'smtp'
        messageId = info.messageId || ''
      }

      const updated = await db.addFounderReply({
        inquiryId: inquiry.id,
        reply: {
          fromRole: 'founder',
          senderUserId: req.user.id,
          senderName,
          senderEmail: req.user.email,
          toEmail: inquiry.clientEmail,
          subject,
          body,
          delivery,
          messageId,
          createdAt: new Date()
        }
      })

      if (updated?.userId) {
        liveEvents.emit(updated.userId, 'founder_replied', {
          inquiryId: updated.id,
          founderId: updated.founderId,
          founderName: senderName,
          company: updated.company,
          subject,
          replies: updated.replies,
          events: updated.events,
          lastEventAt: updated.lastEventAt
        })
      }

      res.json({
        message: delivery === 'smtp'
          ? `Reply sent to ${inquiry.clientEmail}`
          : `Reply saved and delivered to ${inquiry.clientName || inquiry.clientEmail} in StartupReach`,
        replies: updated?.replies || [],
        events: updated?.events || []
      })
    } catch (err) {
      next(err)
    }
  })

  return router
}

module.exports = createFounderPortalRouter
