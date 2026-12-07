const express = require('express')
const pdf = require('pdf-parse')
const mammoth = require('mammoth')
const { requireAuth, requireRole } = require('../auth')
const {
  createHttpError,
  parseResumeWithGemini,
  rankFoundersWithGemini,
  draftEmailWithGemini
} = require('../gemini')

const ALLOWED_TONES = ['Natural', 'Friendly', 'Professional', 'Curious', 'Confident']

function createAiRouter(db) {
  const router = express.Router()

  router.post('/parse', requireAuth, requireRole('client'), async (req, res, next) => {
    try {
      const buffer = Buffer.from(String(req.body?.file || ''), 'base64')
      if (buffer.length > 5 * 1024 * 1024 || buffer.length < 4) {
        throw createHttpError(400, 'Upload a PDF or DOCX under 5 MB.')
      }

      let text = ''
      let detectedMime = 'application/pdf'
      let defaultExt = 'pdf'
      if (buffer.subarray(0, 5).toString() === '%PDF-') {
        text = (await pdf(buffer)).text || ''
      } else if (buffer.subarray(0, 4).toString('hex') === '504b0304') {
        detectedMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        defaultExt = 'docx'
        text = (await mammoth.extractRawText({ buffer })).value || ''
      } else {
        throw createHttpError(400, 'Only PDF and DOCX files are supported.')
      }

      if (!text.trim()) {
        throw createHttpError(400, 'No text found in document. Scanned PDFs are not supported.')
      }

      const profile = await parseResumeWithGemini(text)
      const originalFilename = String(req.body?.filename || `resume.${defaultExt}`).trim().slice(0, 180)
      const resume = await db.saveResumeDocument({
        userId: req.user.id,
        originalFilename,
        mimeType: detectedMime,
        fileSizeBytes: buffer.length,
        fileData: buffer,
        parsedProfile: profile
      })

      res.json({ profile, resume })
    } catch (err) {
      next(err)
    }
  })

  router.post('/match', requireAuth, async (req, res, next) => {
    try {
      const profileText = String(req.body?.profile || '').slice(0, 5000).trim()
      if (!profileText) {
        throw createHttpError(400, 'Add your background profile first before ranking founders.')
      }
      const founders = await db.getFounders()
      const scores = await rankFoundersWithGemini(profileText, founders)
      res.json({ scores })
    } catch (err) {
      next(err)
    }
  })

  router.post('/draft', requireAuth, async (req, res, next) => {
    try {
      const founders = await db.getFounders()
      const founder = founders.find(item => item.id === req.body?.id)
      if (!founder) {
        throw createHttpError(404, 'Founder not found.')
      }

      const facts = {}
      for (const key of ['name', 'headline', 'education', 'experience', 'skills', 'projects', 'interests', 'goal']) {
        facts[key] = String(req.body?.profile?.[key] || '').slice(0, 1000)
      }

      const tone = ALLOWED_TONES.includes(req.body?.tone) ? req.body.tone : 'Natural'
      const topic = String(req.body?.topic || '').slice(0, 200).trim()
      const details = String(req.body?.details || '').slice(0, 500).trim()

      const draft = await draftEmailWithGemini({ founder, facts, tone, topic, details })
      res.json(draft)
    } catch (err) {
      next(err)
    }
  })

  return router
}

module.exports = createAiRouter
