const mongoose = require('mongoose')

const founderSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  ownerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  name: { type: String, required: true },
  role: { type: String, required: true },
  company: { type: String, required: true },
  sector: { type: String, required: true },
  location: { type: String, required: true },
  description: { type: String, required: true },
  background: { type: String, required: true },
  tags: { type: [String], default: [] },
  source: { type: String, required: true },
  website: String,
  color: { type: String, default: 'lavender' },
  socials: { type: mongoose.Schema.Types.Mixed, default: undefined },
  image: { type: String, default: '' },
  imageCredit: String,
  imageSource: String,
  imageLicense: String
}, { versionKey: false })

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['client', 'founder'], default: 'client', required: true },
  avatarUrl: { type: String, default: '' },
  founderProfileId: { type: String, default: '' },
  lastLoginAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
}, { versionKey: false })

const resumeDocumentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  originalFilename: { type: String, required: true, trim: true },
  mimeType: { type: String, required: true },
  fileSizeBytes: { type: Number, required: true },
  fileData: { type: Buffer, required: true },
  parsedProfile: { type: mongoose.Schema.Types.Mixed, default: {} },
  isActive: { type: Boolean, default: true },
  uploadedAt: { type: Date, default: Date.now }
}, { versionKey: false })

const workspaceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  profile: { type: mongoose.Schema.Types.Mixed, default: {} },
  profileConfirmed: { type: Boolean, default: false },
  drafts: { type: mongoose.Schema.Types.Mixed, default: {} },
  saved: { type: [String], default: [] },
  notes: { type: mongoose.Schema.Types.Mixed, default: {} },
  updatedAt: { type: Date, default: Date.now }
}, { versionKey: false })

const replySchema = new mongoose.Schema({
  fromRole: { type: String, enum: ['founder', 'client'], required: true },
  senderUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  senderName: { type: String, required: true },
  senderEmail: { type: String, required: true },
  toEmail: { type: String, required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  delivery: { type: String, enum: ['smtp', 'in-app'], default: 'in-app' },
  messageId: String,
  createdAt: { type: Date, default: Date.now }
}, { _id: true, versionKey: false })

const trackingEventSchema = new mongoose.Schema({
  type: { type: String, enum: ['sent', 'opened', 'replied'], required: true },
  detail: { type: String, default: '' },
  at: { type: Date, default: Date.now }
}, { _id: false, versionKey: false })

const outboxEmailSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  senderName: { type: String, default: '' },
  senderEmail: { type: String, default: '' },
  to: { type: String, required: true },
  from: { type: String, required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  founderId: { type: String, index: true },
  founderName: String,
  company: String,
  status: { type: String, enum: ['sent', 'failed'], required: true },
  messageId: String,
  trackingId: { type: String, index: true },
  openCount: { type: Number, default: 0 },
  openedAt: { type: Date, default: null },
  lastEventAt: { type: Date, default: Date.now },
  events: { type: [trackingEventSchema], default: [] },
  replies: { type: [replySchema], default: [] },
  createdAt: { type: Date, default: Date.now }
}, { versionKey: false })

const Founder = mongoose.models.Founder || mongoose.model('Founder', founderSchema)
const User = mongoose.models.User || mongoose.model('User', userSchema)
const Workspace = mongoose.models.Workspace || mongoose.model('Workspace', workspaceSchema)
const OutboxEmail = mongoose.models.OutboxEmail || mongoose.model('OutboxEmail', outboxEmailSchema)
const ResumeDocument = mongoose.models.ResumeDocument || mongoose.model('ResumeDocument', resumeDocumentSchema)

module.exports = { Founder, User, Workspace, OutboxEmail, ResumeDocument }
