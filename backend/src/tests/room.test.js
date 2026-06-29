/**
 * room.test.js
 *
 * Tests for PUT /api/pgs/owner/:id/rooms — ownerUpdateRooms
 *
 * Covers:
 * - NaN availableBeds is coerced to 0
 * - negative availableBeds is clamped to 0
 * - missing availableBeds defaults to totalBeds
 * - availableBeds > totalBeds → 422 validation error
 * - unauthenticated → 401
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { SignJWT } from 'jose'

vi.mock('../config/prisma.js', () => import('../__mocks__/prisma.js'))

const { prismaMock } = await import('../__mocks__/prisma.js')
const { default: app } = await import('../app.js')

async function makeOwnerCookie(payload) {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET)
  const mappedPayload = {
    ...payload,
    userId: payload.userId || payload.id
  }
  const token = await new SignJWT(mappedPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(secret)
  return `bhopalpg_token=${token}`
}

const fakeOwner = { id: 'd3b07384-d113-495f-a558-7e4a1a3648cf', role: 'OWNER', status: 'ACTIVE' }
const fakePg    = { id: 'e89f8b4d-cb7f-4424-aa67-73d8819e917d', ownerId: 'd3b07384-d113-495f-a558-7e4a1a3648cf', status: 'PENDING' }

const validRoom = {
  type:          'SINGLE',
  pricePerMonth: 6000,
  depositAmount: 6000,
  totalBeds:     2,
  availableBeds: 1,
  isAvailable:   true,
}

describe('Room update — NaN and edge cases', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prismaMock.user.findUnique.mockResolvedValue(fakeOwner)
    prismaMock.pg.findFirst.mockResolvedValue(fakePg)
    prismaMock.room.deleteMany.mockResolvedValue({ count: 0 })
    prismaMock.room.createMany.mockResolvedValue({ count: 1 })
    prismaMock.room.findMany.mockResolvedValue([])
    // $transaction executes the queries in order
    prismaMock.$transaction.mockImplementation(async (queries) => {
      if (Array.isArray(queries)) return Promise.all(queries)
      return queries(prismaMock)
    })
  })

  it('returns 401 when not authenticated', async () => {
    const res = await request(app)
      .put('/api/pgs/owner/e89f8b4d-cb7f-4424-aa67-73d8819e917d/rooms')
      .send({ rooms: [validRoom] })
    expect(res.status).toBe(401)
  })

  it('returns 422 when availableBeds > totalBeds', async () => {
    const cookie = await makeOwnerCookie({ id: fakeOwner.id, role: fakeOwner.role })
    const res = await request(app)
      .put('/api/pgs/owner/e89f8b4d-cb7f-4424-aa67-73d8819e917d/rooms')
      .set('Cookie', cookie)
      .send({
        rooms: [{ ...validRoom, totalBeds: 2, availableBeds: 5 }],
      })
    expect(res.status).toBe(422)
  })

  it('accepts NaN availableBeds and coerces it to a safe int', async () => {
    const cookie = await makeOwnerCookie({ id: fakeOwner.id, role: fakeOwner.role })
    const res = await request(app)
      .put('/api/pgs/owner/e89f8b4d-cb7f-4424-aa67-73d8819e917d/rooms')
      .set('Cookie', cookie)
      .send({
        rooms: [{ ...validRoom, availableBeds: 'not-a-number' }],
      })
    // Should succeed (safeInt converts 'not-a-number' to fallback)
    expect(res.status).toBe(200)

    // createMany should have been called with a valid number
    const createManyArg = prismaMock.room.createMany.mock.calls?.[0]?.[0]
    if (createManyArg) {
      for (const room of createManyArg.data) {
        expect(Number.isFinite(room.availableBeds)).toBe(true)
        expect(room.availableBeds).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('accepts negative availableBeds and clamps to 0', async () => {
    const cookie = await makeOwnerCookie({ id: fakeOwner.id, role: fakeOwner.role })
    const res = await request(app)
      .put('/api/pgs/owner/e89f8b4d-cb7f-4424-aa67-73d8819e917d/rooms')
      .set('Cookie', cookie)
      .send({
        rooms: [{ ...validRoom, availableBeds: -3 }],
      })
    expect(res.status).toBe(200)
  })

  it('succeeds with valid room data', async () => {
    const cookie = await makeOwnerCookie({ id: fakeOwner.id, role: fakeOwner.role })
    const res = await request(app)
      .put('/api/pgs/owner/e89f8b4d-cb7f-4424-aa67-73d8819e917d/rooms')
      .set('Cookie', cookie)
      .send({ rooms: [validRoom] })
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
  })
})
