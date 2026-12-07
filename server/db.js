const mongoose = require('mongoose')
const seedFounders = require('./founders.json')
const { Founder, User, Workspace, OutboxEmail, ResumeDocument } = require('./models')

let connectPromise = null
let foundersCache = null
let foundersCacheAt = 0
const FOUNDERS_CACHE_TTL_MS = 60_000

function dbUnavailableError() {
  const err = new Error('MongoDB connection unavailable. Configure MONGODB_URI and ensure database access is enabled.')
  err.status = 503
  return err
}

function serializeUser(doc) {
  return {
    id: String(doc._id),
    fullName: doc.fullName,
    email: doc.email,
    role: doc.role || 'client',
    avatarUrl: doc.avatarUrl || '',
    founderProfileId: doc.founderProfileId || ''
  }
}

async function connectDb() {
  if (!process.env.MONGODB_URI) {
    throw dbUnavailableError()
  }
  if (mongoose.connection.readyState === 1) return true
  if (!connectPromise) {
    connectPromise = mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DATABASE || 'startupreach',
      serverSelectionTimeoutMS: 8000
    }).then(async () => {
      const count = await Founder.estimatedDocumentCount()
      if (count === 0) {
        await Founder.bulkWrite(
          seedFounders.map(item => ({
            updateOne: { filter: { id: item.id }, update: { $setOnInsert: item }, upsert: true }
          }))
        )
      }
      return true
    }).catch(() => {
      connectPromise = null
      throw dbUnavailableError()
    })
  }
  return connectPromise
}

async function isDbConnected() {
  try {
    await connectDb()
    return true
  } catch {
    return false
  }
}

async function getFounders() {
  if (foundersCache && Date.now() - foundersCacheAt < FOUNDERS_CACHE_TTL_MS) {
    return foundersCache
  }
  await connectDb()
  const list = await Founder.find({}, { _id: 0 }).sort({ id: 1 }).lean()
  foundersCache = list
  foundersCacheAt = Date.now()
  return list
}

async function findUserByEmail(email) {
  await connectDb()
  return User.findOne({ email: String(email).toLowerCase().trim() }).lean()
}

async function findUserById(id) {
  await connectDb()
  const doc = await User.findById(id).lean()
  return doc ? serializeUser(doc) : null
}

async function createUser({ fullName, email, passwordHash, role = 'client' }) {
  await connectDb()
  const user = await User.create({
    fullName,
    email,
    passwordHash,
    role,
    lastLoginAt: new Date()
  })
  if (role === 'client') {
    await Workspace.create({ userId: user._id })
  }
  return serializeUser(user)
}

async function updateUserAccount(userId, { fullName, avatarUrl }) {
  await connectDb()
  const update = {}
  if (typeof fullName === 'string' && fullName.trim()) update.fullName = fullName.trim()
  if (avatarUrl !== undefined) update.avatarUrl = avatarUrl

  const doc = await User.findByIdAndUpdate(userId, update, { returnDocument: 'after' }).lean()
  if (!doc) return null

  if (doc.role === 'founder' && avatarUrl !== undefined) {
    await Founder.updateOne({ ownerUserId: userId }, { $set: { image: avatarUrl } })
    foundersCache = null
  }
  return serializeUser(doc)
}

async function saveResumeDocument({ userId, originalFilename, mimeType, fileSizeBytes, fileData, parsedProfile }) {
  await connectDb()
  await ResumeDocument.updateMany({ userId, isActive: true }, { $set: { isActive: false } })
  const doc = await ResumeDocument.create({
    userId,
    originalFilename,
    mimeType,
    fileSizeBytes,
    fileData,
    parsedProfile,
    isActive: true
  })
  return {
    id: String(doc._id),
    originalFilename: doc.originalFilename,
    mimeType: doc.mimeType,
    fileSizeBytes: doc.fileSizeBytes,
    parsedProfile: doc.parsedProfile,
    isActive: doc.isActive,
    uploadedAt: doc.uploadedAt
  }
}

async function listResumeDocuments(userId) {
  await connectDb()
  const docs = await ResumeDocument.find({ userId }, { fileData: 0 }).sort({ uploadedAt: -1 }).limit(25).lean()
  return docs.map(({ _id, userId: _uid, ...rest }) => ({ id: String(_id), ...rest }))
}

async function getResumeDocumentFile(resumeId, userId) {
  await connectDb()
  const doc = await ResumeDocument.findOne({ _id: resumeId, userId }).lean()
  if (!doc) return null
  return {
    id: String(doc._id),
    originalFilename: doc.originalFilename,
    mimeType: doc.mimeType,
    fileSizeBytes: doc.fileSizeBytes,
    fileData: doc.fileData,
    parsedProfile: doc.parsedProfile,
    isActive: doc.isActive,
    uploadedAt: doc.uploadedAt
  }
}

async function activateResumeDocument(resumeId, userId) {
  await connectDb()
  const target = await ResumeDocument.findOne({ _id: resumeId, userId }).lean()
  if (!target) return null
  await ResumeDocument.updateMany({ userId, isActive: true }, { $set: { isActive: false } })
  const updated = await ResumeDocument.findOneAndUpdate(
    { _id: resumeId, userId },
    { $set: { isActive: true } },
    { returnDocument: 'after', projection: { fileData: 0 } }
  ).lean()
  if (!updated) return null
  const { _id, userId: _uid, ...rest } = updated
  return { id: String(_id), ...rest }
}

async function deleteResumeDocument(resumeId, userId) {
  await connectDb()
  const deleted = await ResumeDocument.findOneAndDelete({ _id: resumeId, userId }).lean()
  return Boolean(deleted)
}

async function touchUserLogin(userId) {
  await connectDb()
  const doc = await User.findByIdAndUpdate(
    userId,
    { lastLoginAt: new Date() },
    { returnDocument: 'after' }
  ).lean()
  return doc ? serializeUser(doc) : null
}

async function getFounderByOwner(userId) {
  await connectDb()
  return Founder.findOne({ ownerUserId: userId }, { _id: 0 }).lean()
}

async function upsertFounderProfile(userId, payload) {
  await connectDb()
  const [existing, userDoc] = await Promise.all([
    Founder.findOne({ ownerUserId: userId }),
    User.findById(userId, { avatarUrl: 1 }).lean()
  ])
  const slugBase = String(payload.company || 'founder')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'founder'
  const id = existing?.id || `${slugBase}-${String(userId).slice(-6)}`

  const doc = await Founder.findOneAndUpdate(
    { ownerUserId: userId },
    {
      id,
      ownerUserId: userId,
      name: payload.name,
      role: payload.role,
      company: payload.company,
      sector: payload.sector,
      location: payload.location,
      description: payload.description,
      background: payload.background,
      tags: payload.tags,
      source: payload.source,
      website: payload.website || '',
      socials: payload.socials || undefined,
      color: existing?.color || 'lavender',
      image: existing?.image || userDoc?.avatarUrl || ''
    },
    { upsert: true, returnDocument: 'after' }
  ).lean()

  await User.findByIdAndUpdate(userId, { founderProfileId: id })
  foundersCache = null
  const { _id, ...clean } = doc
  return clean
}

async function getFounderInquiries(userId, userEmail) {
  await connectDb()
  const founderDoc = await Founder.findOne({ ownerUserId: userId }).lean()
  const normalizedEmail = String(userEmail).toLowerCase()
  const query = founderDoc
    ? { $or: [{ founderId: founderDoc.id }, { to: normalizedEmail }] }
    : { to: normalizedEmail }
  const docs = await OutboxEmail.find(query).sort({ createdAt: -1 }).limit(100).lean()
  const missingSenderIds = [...new Set(docs.filter(d => !d.senderEmail && d.userId).map(d => String(d.userId)))]
  const senderMap = new Map()
  if (missingSenderIds.length) {
    const users = await User.find({ _id: { $in: missingSenderIds } }, { fullName: 1, email: 1 }).lean()
    users.forEach(u => senderMap.set(String(u._id), u))
  }
  return docs.map(({ _id, userId: uid, ...rest }) => {
    const fallbackSender = senderMap.get(String(uid))
    return {
      id: String(_id),
      senderName: rest.senderName || fallbackSender?.fullName || '',
      senderEmail: rest.senderEmail || fallbackSender?.email || '',
      ...rest
    }
  })
}

async function getFounderInquiryById(inquiryId, userId, userEmail) {
  await connectDb()
  const inquiry = await OutboxEmail.findById(inquiryId).lean()
  if (!inquiry) return null
  const founderDoc = await Founder.findOne({ ownerUserId: userId }).lean()
  const matchesOwner =
    (founderDoc && inquiry.founderId === founderDoc.id) ||
    String(inquiry.to || '').toLowerCase() === String(userEmail || '').toLowerCase()
  if (!matchesOwner) return null

  let clientEmail = inquiry.senderEmail
  let clientName = inquiry.senderName
  if (!clientEmail && inquiry.userId) {
    const clientUser = await User.findById(inquiry.userId, { email: 1, fullName: 1 }).lean()
    clientEmail = clientUser?.email || ''
    clientName = clientName || clientUser?.fullName || ''
  }
  return {
    id: String(inquiry._id),
    userId: String(inquiry.userId),
    clientEmail,
    clientName,
    founderId: inquiry.founderId || '',
    subject: inquiry.subject
  }
}

async function addFounderReply({ inquiryId, reply }) {
  await connectDb()
  const now = new Date()
  const updated = await OutboxEmail.findByIdAndUpdate(
    inquiryId,
    {
      $push: {
        replies: reply,
        events: {
          type: 'replied',
          detail: `Reply from ${reply.senderName}`,
          at: now
        }
      },
      $set: { lastEventAt: now }
    },
    { returnDocument: 'after' }
  ).lean()
  if (!updated) return null

  if (updated.founderId && updated.userId) {
    await Workspace.updateOne(
      { userId: updated.userId, [`drafts.${updated.founderId}`]: { $exists: true } },
      { $set: { [`drafts.${updated.founderId}.status`]: 'Replied', updatedAt: now } }
    )
  }

  return {
    id: String(updated._id),
    userId: String(updated.userId),
    founderId: updated.founderId || '',
    founderName: updated.founderName || '',
    company: updated.company || '',
    subject: updated.subject,
    lastEventAt: updated.lastEventAt,
    events: updated.events || [],
    replies: updated.replies || []
  }
}

async function markEmailOpened({ trackingId, inquiryId, detail = 'Email opened' }) {
  await connectDb()
  const filter = trackingId ? { trackingId } : { _id: inquiryId }
  const existing = await OutboxEmail.findOne(filter).lean()
  if (!existing) return null

  const now = new Date()
  const updated = await OutboxEmail.findOneAndUpdate(
    filter,
    {
      $inc: { openCount: 1 },
      $set: {
        openedAt: existing.openedAt || now,
        lastEventAt: now
      },
      $push: {
        events: { type: 'opened', detail, at: now }
      }
    },
    { returnDocument: 'after' }
  ).lean()

  if (!updated) return null
  return {
    id: String(updated._id),
    userId: String(updated.userId),
    founderId: updated.founderId || '',
    founderName: updated.founderName || '',
    company: updated.company || '',
    to: updated.to,
    subject: updated.subject,
    openCount: updated.openCount || 0,
    openedAt: updated.openedAt,
    lastEventAt: updated.lastEventAt,
    events: updated.events || []
  }
}

async function findFounderOwnerUserId(founderId, recipientEmail) {
  await connectDb()
  if (founderId) {
    const f = await Founder.findOne({ id: founderId }, { ownerUserId: 1 }).lean()
    if (f?.ownerUserId) return String(f.ownerUserId)
  }
  if (recipientEmail) {
    const u = await User.findOne(
      { email: String(recipientEmail).toLowerCase().trim(), role: 'founder' },
      { _id: 1 }
    ).lean()
    if (u?._id) return String(u._id)
  }
  return null
}

async function loadWorkspace(userId) {
  await connectDb()
  const doc = await Workspace.findOne({ userId }, { _id: 0, userId: 0 }).lean()
  if (doc) return doc
  const created = await Workspace.create({ userId })
  return {
    profile: created.profile,
    profileConfirmed: created.profileConfirmed,
    drafts: created.drafts,
    saved: created.saved,
    notes: created.notes
  }
}

async function saveWorkspace(userId, state) {
  await connectDb()
  await Workspace.findOneAndUpdate(
    { userId },
    {
      userId,
      profile: state.profile,
      profileConfirmed: Boolean(state.profileConfirmed),
      drafts: state.drafts,
      saved: state.saved,
      notes: state.notes,
      updatedAt: new Date()
    },
    { upsert: true, returnDocument: 'after' }
  )
  return { saved: true }
}

async function recordOutboxEmail(entry) {
  await connectDb()
  const doc = await OutboxEmail.create(entry)
  return {
    id: String(doc._id),
    senderName: doc.senderName,
    senderEmail: doc.senderEmail,
    to: doc.to,
    from: doc.from,
    subject: doc.subject,
    body: doc.body,
    founderId: doc.founderId,
    founderName: doc.founderName,
    company: doc.company,
    status: doc.status,
    messageId: doc.messageId,
    trackingId: doc.trackingId,
    openCount: doc.openCount || 0,
    openedAt: doc.openedAt || null,
    lastEventAt: doc.lastEventAt || doc.createdAt,
    events: doc.events || [],
    replies: doc.replies || [],
    createdAt: doc.createdAt
  }
}

async function getOutboxEmails(userId) {
  await connectDb()
  const docs = await OutboxEmail.find({ userId }).sort({ createdAt: -1 }).limit(100).lean()
  return docs.map(({ _id, userId: _uid, ...rest }) => ({
    id: String(_id),
    openCount: rest.openCount || 0,
    openedAt: rest.openedAt || null,
    lastEventAt: rest.lastEventAt || rest.createdAt,
    events: rest.events || [],
    replies: rest.replies || [],
    ...rest
  }))
}

module.exports = {
  connectDb,
  isDbConnected,
  getFounders,
  findUserByEmail,
  findUserById,
  createUser,
  touchUserLogin,
  updateUserAccount,
  saveResumeDocument,
  listResumeDocuments,
  getResumeDocumentFile,
  activateResumeDocument,
  deleteResumeDocument,
  getFounderByOwner,
  upsertFounderProfile,
  getFounderInquiries,
  getFounderInquiryById,
  addFounderReply,
  markEmailOpened,
  findFounderOwnerUserId,
  loadWorkspace,
  saveWorkspace,
  recordOutboxEmail,
  getOutboxEmails
}
