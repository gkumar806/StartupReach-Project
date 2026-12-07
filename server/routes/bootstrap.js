const express = require('express')
const { getTokenUser, clearAuthCookie } = require('../auth')

function createBootstrapRouter(db) {
  const router = express.Router()

  router.get('/', async (req, res, next) => {
    try {
      const tokenUser = getTokenUser(req)
      if (!tokenUser) {
        const founders = await db.getFounders()
        return res.json({ user: null, founders })
      }

      const [founders, user] = await Promise.all([
        db.getFounders(),
        db.findUserById(tokenUser.id)
      ])

      if (!user) {
        clearAuthCookie(res)
        return res.json({ user: null, founders })
      }

      if (user.role === 'founder') {
        return res.json({ user, founders })
      }

      const [state, outboxEmails, resumes] = await Promise.all([
        db.loadWorkspace(user.id),
        db.getOutboxEmails(user.id),
        db.listResumeDocuments(user.id)
      ])

      res.json({ user, founders, state, outboxEmails, resumes })
    } catch (err) {
      next(err)
    }
  })

  return router
}

module.exports = createBootstrapRouter
