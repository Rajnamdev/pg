/**
 * pg.routes.test.js
 *
 * Verifies that static pg routes are NOT shadowed by the /:slug param route.
 * These are smoke tests that only check HTTP status — no business logic.
 */
import { describe, it, expect, vi, beforeAll } from 'vitest'
import request from 'supertest'

// ── Mock Prisma BEFORE importing app ──────────────────────────────────────────
vi.mock('../config/prisma.js', () => import('../__mocks__/prisma.js'))

// ── Import mocks after vi.mock calls ─────────────────────────────────────────
const { prismaMock } = await import('../__mocks__/prisma.js')

// ── Import app ───────────────────────────────────────────────────────────────
const { default: app } = await import('../app.js')

describe('PG route ordering — static paths must NOT be shadowed by /:slug', () => {
  beforeAll(() => {
    // Return empty arrays for all list queries so routes don't throw
    prismaMock.locality.findMany.mockResolvedValue([])
    prismaMock.pg.findMany.mockResolvedValue([])
    prismaMock.pg.count.mockResolvedValue(0)
  })

  it('GET /api/pgs/meta/localities — returns 200 (not caught by /:slug)', async () => {
    const res = await request(app).get('/api/pgs/meta/localities')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
  })

  it('GET /api/pgs/meta/popular-localities — returns 200 (not caught by /:slug)', async () => {
    const res = await request(app).get('/api/pgs/meta/popular-localities')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
  })

  it('GET /api/pgs/featured — returns 200 (not caught by /:slug)', async () => {
    prismaMock.pg.findMany.mockResolvedValue([])
    const res = await request(app).get('/api/pgs/featured')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
  })

  it('GET /api/pgs/owner/my-pgs — returns 401 (auth required, not caught by /:slug)', async () => {
    const res = await request(app).get('/api/pgs/owner/my-pgs')
    // Should hit requireRole middleware → 401, NOT the /:slug handler
    expect(res.status).toBe(401)
  })

  it('GET /api/pgs/admin/all — returns 401 (auth required, not caught by /:slug)', async () => {
    const res = await request(app).get('/api/pgs/admin/all')
    expect(res.status).toBe(401)
  })

  it('GET /api/pgs/:slug — falls through to slug handler when no static match', async () => {
    prismaMock.pg.findUnique.mockResolvedValue(null) // no PG found → 404
    const res = await request(app).get('/api/pgs/a-pg-that-does-not-exist')
    // 404 from the slug handler, not a different route
    expect(res.status).toBe(404)
  })
})
