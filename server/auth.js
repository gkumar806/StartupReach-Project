const crypto = require('crypto')

const COOKIE_NAME = 'sr_token'
const TOKEN_TTL_SEC = 7 * 24 * 60 * 60
const fallbackSecret = crypto.randomBytes(32).toString('hex')

function getJwtSecret() {
  return (process.env.JWT_SECRET || '').trim() || fallbackSecret
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password, stored) {
  const [salt, expectedHex] = String(stored || '').split(':')
  if (!salt || !expectedHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(expectedHex, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

function base64url(input) {
  return Buffer.from(input).toString('base64url')
}

function signToken(payload, ttlSec = TOKEN_TTL_SEC) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const exp = Math.floor(Date.now() / 1000) + ttlSec
  const body = base64url(JSON.stringify({ ...payload, exp }))
  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${body}`)
    .digest('base64url')
  return `${header}.${body}.${signature}`
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, body, sig] = parts
  const expectedSig = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${body}`)
    .digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null
    return decoded
  } catch {
    return null
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || ''
  const out = {}
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) out[key] = decodeURIComponent(val)
  }
  return out
}

function setAuthCookie(req, res, token) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https'
  const secure = isHttps ? '; Secure' : ''
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${TOKEN_TTL_SEC}; SameSite=Lax${secure}`
  )
}

function clearAuthCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`)
}

function getTokenUser(req) {
  const cookies = parseCookies(req)
  const payload = verifyToken(cookies[COOKIE_NAME])
  if (!payload?.id) return null
  return {
    id: payload.id,
    email: payload.email,
    fullName: payload.fullName,
    role: payload.role || 'client',
    founderProfileId: payload.founderProfileId || ''
  }
}

function requireAuth(req, res, next) {
  const user = getTokenUser(req)
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' })
  }
  req.user = user
  next()
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ error: `This action requires a ${role} account.` })
    }
    next()
  }
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  setAuthCookie,
  clearAuthCookie,
  getTokenUser,
  requireAuth,
  requireRole
}
