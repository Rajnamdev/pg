/**
 * review.test.js
 *
 * Tests for:
 * - POST /api/pgs/:slug/reviews
 *   - isApproved: false (requires moderation)
 *   - duplicate guard returns 409
 *   - unauthenticated returns 401
 *   - missing rating returns 422
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { SignJWT } from 'jose'

vi.mock('../config/prisma.js', () => import('../__mocks__/prisma.js'))

const { prismaMock } = await import('../__mocks__/prisma.js')
const { default: app } = await import('../app.js')

// Create a student session cookie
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

const fakePg = { id: 'pg-uuid-1', slug: 'green-palace-pg', status: 'APPROVED' }
const fakeStudent = { id: 'student-uuid-1', name: 'Priya Sharma', email: 'priya@test.com', phone: '9000000001' }

describe('Review routes', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('POST /api/pgs/:slug/reviews', () => {
    it('returns 401 when student is not logged in', async () => {
      const res = await request(app)
        .post('/api/pgs/green-palace-pg/reviews')
        .send({ rating: 4, comment: 'Great place!' })
      expect(res.status).toBe(401)
    })

    it('returns 422 when rating is missing', async () => {
      prismaMock.pg.findUnique.mockResolvedValue(fakePg)
      prismaMock.studentLead.findUnique.mockResolvedValue(fakeStudent)
      const cookie = await makeStudentCookie({ id: fakeStudent.id, name: fakeStudent.name })

      const res = await request(app)
        .post('/api/pgs/green-palace-pg/reviews')
        .set('Cookie', cookie)
        .send({ comment: 'No rating given' })

      expect(res.status).toBe(422)
    })

    it('creates review with isApproved=false (moderation required)', async () => {
      prismaMock.pg.findUnique.mockResolvedValue(fakePg)
      prismaMock.studentLead.findUnique.mockResolvedValue(fakeStudent)
      prismaMock.review.findFirst.mockResolvedValue(null)        // no existing review
      prismaMock.review.create.mockResolvedValue({
        id:          'review-uuid-1',
        studentName: fakeStudent.name,
        rating:      5,
        comment:     'Excellent!',
        createdAt:   new Date(),
      })
      const cookie = await makeStudentCookie({ id: fakeStudent.id, name: fakeStudent.name })

      const res = await request(app)
        .post('/api/pgs/green-palace-pg/reviews')
        .set('Cookie', cookie)
        .send({ rating: 5, comment: 'Excellent!' })

      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      // Verify the controller called create with isApproved: false
      expect(prismaMock.review.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ isApproved: false }),
        })
      )
    })

    it('returns 409 when student already reviewed this PG', async () => {
      prismaMock.pg.findUnique.mockResolvedValue(fakePg)
      prismaMock.studentLead.findUnique.mockResolvedValue(fakeStudent)
      // Return existing review → duplicate guard should fire
      prismaMock.review.findFirst.mockResolvedValue({ id: 'existing-review', studentName: fakeStudent.name })
      const cookie = await makeStudentCookie({ id: fakeStudent.id, name: fakeStudent.name })

      const res = await request(app)
        .post('/api/pgs/green-palace-pg/reviews')
        .set('Cookie', cookie)
        .send({ rating: 4, comment: 'Second attempt' })

      expect(res.status).toBe(409)
      expect(res.body.success).toBe(false)
    })

    it('returns 404 when PG does not exist', async () => {
      prismaMock.pg.findUnique.mockResolvedValue(null)
      prismaMock.studentLead.findUnique.mockResolvedValue(fakeStudent)
      const cookie = await makeStudentCookie({ id: fakeStudent.id, name: fakeStudent.name })

      const res = await request(app)
        .post('/api/pgs/nonexistent-slug/reviews')
        .set('Cookie', cookie)
        .send({ rating: 3, comment: 'Where is this PG?' })

      expect(res.status).toBe(404)
    })
  })
})
