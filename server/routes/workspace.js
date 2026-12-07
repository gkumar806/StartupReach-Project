const express = require('express')
const { requireAuth, requireRole } = require('../auth')

const isPlainObject = val => Boolean(val) && typeof val === 'object' && !Array.isArray(val)

function createWorkspaceRouter(db) {
  const router = express.Router()

  router.get('/', requireAuth, requireRole('client'), async (req, res, next) => {
    try {
      const [founders, state] = await Promise.all([
        db.getFounders(),
        db.loadWorkspace(req.user.id)
      ])
      res.json({ founders, state })
    } catch (err) {
      next(err)
    }
  })

  router.put('/', requireAuth, requireRole('client'), async (req, res, next) => {
    try {
      const state = req.body?.state
      if (
        !isPlainObject(state) ||
        !isPlainObject(state.profile) ||
        !isPlainObject(state.drafts) ||
        !isPlainObject(state.notes) ||
        !Array.isArray(state.saved)
      ) {
        return res.status(400).json({ error: 'Invalid workspace payload.' })
      }
      if (Buffer.byteLength(JSON.stringify(state)) > 1_000_000) {
        return res.status(413).json({ error: 'Workspace exceeds 1 MB limit.' })
      }
      const result = await db.saveWorkspace(req.user.id, state)
      res.json(result)
    } catch (err) {
      next(err)
    }
  })

  return router
}

module.exports = createWorkspaceRouter
