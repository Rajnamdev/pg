import bcrypt from 'bcryptjs'
import { SignJWT } from 'jose'
import { authRepo } from '../repositories/auth.repository.js'

import { JWT_SECRET_BYTES } from '../config/jwt.js'

const JWT_SECRET  = JWT_SECRET_BYTES
const COOKIE_NAME = 'bhopalpg_token'
const COOKIE_OPTS = {
  httpOnly:  true,
  secure:    process.env.NODE_ENV === 'production',
  sameSite:  'lax',
  maxAge:    7 * 24 * 60 * 60 * 1000, // 7 days in ms (Express uses ms)
  path:      '/',
}

async function issueToken(res, user) {
  const token = await new SignJWT({ userId: user.id, email: user.email, role: user.role, name: user.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET)
  res.cookie(COOKIE_NAME, token, COOKIE_OPTS)
}

export const authService = {
  async register({ name, email, phone, password }) {
    const existing = await authRepo.findByEmail(email)
    if (existing) return { error: 'An account with this email already exists.' }
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await authRepo.create({ name, email, phone, passwordHash })
    return { user, message: 'Registration successful! Your account is pending admin approval.' }
  },

  async login(res, { email, password }) {
    const user = await authRepo.findByEmail(email)
    // Timing-safe: always run bcrypt regardless of whether user exists
    const dummy = '$2a$12$invalidhashfortimingnormalization'
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : await bcrypt.compare(password, dummy)
    if (!user || !valid) return { error: 'Invalid email or password.' }
    if (user.status === 'PENDING')   return { error: 'Your account is pending admin approval.' }
    if (user.status === 'SUSPENDED') return { error: 'Your account has been suspended. Contact support.' }
    await issueToken(res, user)
    const { passwordHash: _, ...safeUser } = user
    return { user: safeUser }
  },

  logout(res) {
    res.clearCookie(COOKIE_NAME, { path: '/' })
    return { message: 'Logged out successfully.' }
  },
}
