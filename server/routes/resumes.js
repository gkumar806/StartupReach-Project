const express = require('express')
const { requireAuth, requireRole } = require('../auth')

function createResumesRouter(db) {
  const router = express.Router()

  router.get('/', requireAuth, requireRole('client'), async (req, res, next) => {
    try {
      const resumes = await db.listResumeDocuments(req.user.id)
      res.json({ resumes })
    } catch (err) {
      next(err)
    }
  })

  router.get('/:resumeId/download', requireAuth, requireRole('client'), async (req, res, next) => {
    try {
      const doc = await db.getResumeDocumentFile(req.params.resumeId, req.user.id)
      if (!doc) {
        return res.status(404).json({ error: 'Resume not found.' })
      }
      const safeName = String(doc.originalFilename || 'resume').replace(/[^a-zA-Z0-9._-]/g, '_')
      res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream')
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`)
      res.send(Buffer.isBuffer(doc.fileData) ? doc.fileData : Buffer.from(doc.fileData.buffer || doc.fileData))
    } catch (err) {
      next(err)
    }
  })

  router.post('/:resumeId/activate', requireAuth, requireRole('client'), async (req, res, next) => {
    try {
      const resume = await db.activateResumeDocument(req.params.resumeId, req.user.id)
      if (!resume) {
        return res.status(404).json({ error: 'Resume not found.' })
      }
      res.json({ resume })
    } catch (err) {
      next(err)
    }
  })

  router.delete('/:resumeId', requireAuth, requireRole('client'), async (req, res, next) => {
    try {
      const deleted = await db.deleteResumeDocument(req.params.resumeId, req.user.id)
      if (!deleted) {
        return res.status(404).json({ error: 'Resume not found.' })
      }
      res.json({ deleted: true })
    } catch (err) {
      next(err)
    }
  })

  return router
}

module.exports = createResumesRouter
