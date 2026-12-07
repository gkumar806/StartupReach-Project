const express = require('express')

function createFoundersRouter(db) {
  const router = express.Router()

  router.get('/', async (req, res, next) => {
    try {
      const founders = await db.getFounders()
      res.json({ founders })
    } catch (err) {
      next(err)
    }
  })

  return router
}

module.exports = createFoundersRouter
