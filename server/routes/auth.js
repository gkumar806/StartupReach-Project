const express = require('express')
const {
  hashPassword,
  verifyPassword,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  requireAuth
} = require('../auth')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_ROLES = ['client', 'founder']

function createAuthRouter(db) {
  const router = express.Router()

  router.post('/register', async (req, res, next) => {
    try {
      const fullName = String(req.body?.fullName || '').trim()
      const email = String(req.body?.email || '').trim().toLowerCase()
      const password = String(req.body?.password || '')
      const role = VALID_ROLES.includes(req.body?.role) ? req.body.role : 'client'

      if (fullName.length < 2 || fullName.length > 120) {
        return res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' })
      }
      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' })
      }
      if (password.length < 6 || password.length > 128) {
        return res.status(400).json({ error: 'Password must be at least 6 characters.' })
      }

      const existing = await db.findUserByEmail(email)
      if (existing) {
        return res.status(409).json({
          error: `An account with this email already exists (${existing.role} account). Please sign in.`
        })
      }

      const user = await db.createUser({
        fullName,
        email,
        passwordHash: hashPassword(password),
        role
      })
      const token = signToken(user)
      setAuthCookie(req, res, token)
      res.status(201).json({ user })
    } catch (err) {
      next(err)
    }
  })

  router.post('/login', async (req, res, next) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase()
      const password = String(req.body?.password || '')
      const expectedRole = VALID_ROLES.includes(req.body?.role) ? req.body.role : ''

      if (!EMAIL_RE.test(email) || !password) {
        return res.status(400).json({ error: 'Email and password are required.' })
      }

      const existing = await db.findUserByEmail(email)
      if (!existing || !verifyPassword(password, existing.passwordHash)) {
        return res.status(401).json({ error: 'Invalid email or password.' })
      }
      if (expectedRole && existing.role !== expectedRole) {
        return res.status(403).json({
          error: `This email is registered as a ${existing.role} account. Switch to the ${existing.role} tab to sign in.`
        })
      }

      const user = await db.touchUserLogin(existing._id)
      const token = signToken(user)
      setAuthCookie(req, res, token)
      res.json({ user })
    } catch (err) {
      next(err)
    }
  })

  router.post('/logout', (req, res) => {
    clearAuthCookie(res)
    res.json({ ok: true })
  })

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const user = await db.findUserById(req.user.id)
      if (!user) {
        clearAuthCookie(res)
        return res.status(401).json({ error: 'Session expired. Please sign in again.' })
      }
      res.json({ user })
    } catch (err) {
      next(err)
    }
  })

  router.patch('/profile', requireAuth, async (req, res, next) => {
    try {
      const updates = {}
      if (req.body?.fullName !== undefined) {
        const fullName = String(req.body.fullName || '').trim()
        if (fullName.length < 2 || fullName.length > 120) {
          return res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' })
        }
        updates.fullName = fullName
      }

      if (req.body?.avatarDataUrl !== undefined) {
        const raw = String(req.body.avatarDataUrl || '').trim()
        if (raw === '') {
          updates.avatarUrl = ''
        } else {
          if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(raw)) {
            return res.status(400).json({ error: 'Upload a valid PNG, JPG, or WebP image.' })
          }
          if (Buffer.byteLength(raw) > 2 * 1024 * 1024) {
            return res.status(400).json({ error: 'Profile image must be under 2 MB.' })
          }
          updates.avatarUrl = raw
        }
      }

      const user = await db.updateUserAccount(req.user.id, updates)
      if (!user) {
        return res.status(404).json({ error: 'User not found.' })
      }
      const token = signToken({
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        founderProfileId: user.founderProfileId
      })
      setAuthCookie(req, res, token)
      res.json({ user })
    } catch (err) {
      next(err)
    }
  })

  router.delete('/avatar', requireAuth, async (req, res, next) => {
    try {
      const user = await db.updateUserAccount(req.user.id, { avatarUrl: '' })
      if (!user) {
        return res.status(404).json({ error: 'User not found.' })
      }
      res.json({ user })
    } catch (err) {
      next(err)
    }
  })

  return router
}

module.exports = createAuthRouter
