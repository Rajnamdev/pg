/**
 * student.test.js
 *
 * Tests for:
 * - POST /api/student/saved — toggleSavePg
 *   - unauthenticated → 401
 *   - PG not found → 404
 *   - PG not APPROVED → 404
 *   - APPROVED PG → saves (201 / 200)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { SignJWT } from 'jose'

vi.mock('../config/prisma.js', () => import('../__mocks__/prisma.js'))

const { prismaMock } = await import('../__mocks__/prisma.js')
const { default: app } = await import('../app.js')

async function makeStudentCookie(payload) {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET)
  const mappedPayload = {
    ...payload,
    studentId: payload.studentId || payload.id
  }
  const token = await new SignJWT(mappedPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(secret)
  return `bhopalpg_student_token=${token}`
}

const fakeStudent = {
  id:    'student-uuid-1',
  name:  'Arjun Singh',
  email: 'arjun@test.com',
  phone: '9000000002',
}
const approvedPg  = { id: 'pg-uuid-1', status: 'APPROVED' }
const pendingPg   = { id: 'pg-uuid-2', status: 'PENDING' }

describe('Student routes — toggleSavePg', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 without student session', async () => {
    const res = await request(app)
      .post('/api/student/saved')
      .send({ pgId: 'pg-uuid-1' })
    expect(res.status).toBe(401)
  })

  it('returns 404 when pgId does not exist', async () => {
    prismaMock.studentLead.findUnique.mockResolvedValue(fakeStudent)
    prismaMock.pg.findUnique.mockResolvedValue(null)
    const cookie = await makeStudentCookie({ id: fakeStudent.id })

    const res = await request(app)
      .post('/api/student/saved')
      .set('Cookie', cookie)
      .send({ pgId: 'does-not-exist' })

    expect(res.status).toBe(404)
  })

  it('returns 404 when PG exists but is not APPROVED', async () => {
    prismaMock.studentLead.findUnique.mockResolvedValue(fakeStudent)
    prismaMock.pg.findUnique.mockResolvedValue(pendingPg)
    const cookie = await makeStudentCookie({ id: fakeStudent.id })

    const res = await request(app)
      .post('/api/student/saved')
      .set('Cookie', cookie)
      .send({ pgId: pendingPg.id })

    expect(res.status).toBe(404)
  })

  it('saves an APPROVED PG successfully (no existing bookmark)', async () => {
    prismaMock.studentLead.findUnique.mockResolvedValue(fakeStudent)
    prismaMock.pg.findUnique.mockResolvedValue(approvedPg)
    prismaMock.savedPg.findUnique.mockResolvedValue(null) // not yet saved
    prismaMock.savedPg.create.mockResolvedValue({ id: 'saved-uuid-1', studentId: fakeStudent.id, pgId: approvedPg.id })
    const cookie = await makeStudentCookie({ id: fakeStudent.id })

    const res = await request(app)
      .post('/api/student/saved')
      .set('Cookie', cookie)
      .send({ pgId: approvedPg.id })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(prismaMock.savedPg.create).toHaveBeenCalled()
  })

  it('unsaves an already-saved APPROVED PG (bookmark toggle)', async () => {
    prismaMock.studentLead.findUnique.mockResolvedValue(fakeStudent)
    prismaMock.pg.findUnique.mockResolvedValue(approvedPg)
    prismaMock.savedPg.findUnique.mockResolvedValue({ id: 'saved-uuid-1' }) // already saved
    prismaMock.savedPg.delete.mockResolvedValue({ id: 'saved-uuid-1' })
    const cookie = await makeStudentCookie({ id: fakeStudent.id })

    const res = await request(app)
      .post('/api/student/saved')
      .set('Cookie', cookie)
      .send({ pgId: approvedPg.id })

    expect(res.status).toBe(200)
    expect(prismaMock.savedPg.delete).toHaveBeenCalled()
  })
})
