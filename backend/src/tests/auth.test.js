/**
 * auth.test.js
 *
 * Tests for:
 * - POST /api/auth/login  (valid, bad password, bad email)
 * - GET  /api/auth/me     (with valid cookie, without cookie)
 * - DELETE /api/auth/logout
 */
import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest'
import request from 'supertest'
import bcryptjs from 'bcryptjs'

vi.mock('../config/prisma.js', () => import('../__mocks__/prisma.js'))

const { prismaMock } = await import('../__mocks__/prisma.js')
const { default: app } = await import('../app.js')

// Helper: create a signed JWT cookie the way the auth service does
import { SignJWT } from 'jose'
async function makeCookie(payload) {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET)
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(secret)
  return `bhopalpg_token=${token}`
}

describe('Auth routes', () => {
  let fakeOwner

  beforeAll(async () => {
    const hashedPassword = await bcryptjs.hash('Secret@123', 10)
    fakeOwner = {
      id:           'owner-uuid-1',
      name:         'Ramesh Kumar',
      email:        'ramesh@test.com',
      phone:        '9876543210',
      role:         'OWNER',
      status:       'ACTIVE',
      passwordHash: hashedPassword,
    }
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Login ───────────────────────────────────────────────────────────────────
  describe('POST /api/auth/login', () => {
    it('returns 200 and sets cookie on valid credentials', async () => {
      prismaMock.user.findUnique.mockResolvedValue(fakeOwner)

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ramesh@test.com', password: 'Secret@123' })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.user.email).toBe('ramesh@test.com')
      expect(res.headers['set-cookie']).toBeDefined()
    })

    it('returns 401 on wrong password', async () => {
      prismaMock.user.findUnique.mockResolvedValue(fakeOwner)

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ramesh@test.com', password: 'WrongPassword!' })

      expect(res.status).toBe(401)
      expect(res.body.success).toBe(false)
    })

    it('returns 401 when user does not exist', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null)

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ghost@test.com', password: 'Secret@123' })

      expect(res.status).toBe(401)
    })

    it('returns 401 when user account is SUSPENDED', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ ...fakeOwner, status: 'SUSPENDED' })

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ramesh@test.com', password: 'Secret@123' })

      expect(res.status).toBe(401)
    })

    it('returns 422 when email is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ password: 'Secret@123' })
      expect(res.status).toBe(422)
    })
  })

  // ── GET /me ─────────────────────────────────────────────────────────────────
  describe('GET /api/auth/me', () => {
    it('returns 401 when no cookie is sent', async () => {
      const res = await request(app).get('/api/auth/me')
      expect(res.status).toBe(401)
    })

    it('returns 200 with user data when valid cookie is sent', async () => {
      prismaMock.user.findUnique.mockResolvedValue(fakeOwner)
      const cookie = await makeCookie({ userId: fakeOwner.id, role: fakeOwner.role })

      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookie)

      expect(res.status).toBe(200)
      expect(res.body.data.user.userId).toBe(fakeOwner.id)
    })

    it('returns 401 when token is tampered', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', 'bhopalpg_token=this.is.not.valid.jwt')
      expect(res.status).toBe(401)
    })
  })

  // ── Logout ──────────────────────────────────────────────────────────────────
  describe('DELETE /api/auth/logout', () => {
    it('returns 200 and clears cookie', async () => {
      const res = await request(app).delete('/api/auth/logout')
      expect(res.status).toBe(200)
      // Cookie should be cleared (Max-Age=0 or expires in past)
      const setCookie = res.headers['set-cookie']
      if (setCookie) {
        const cleared = setCookie.some(c => {
          const lower = c.toLowerCase()
          return lower.includes('max-age=0') || lower.includes('expires=thu, 01 jan 1970')
        })
        expect(cleared).toBe(true)
      }
    })
  })
})
