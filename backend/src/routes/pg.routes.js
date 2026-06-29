import { Router } from 'express'
import { pgController } from '../controllers/pg.controller.js'
import { reviewController } from '../controllers/review.controller.js'
import { requireAuth, requireRole, requireStudent } from '../middleware/auth.js'
import { prisma } from '../config/prisma.js'
import { ok, Errors } from '../utils/response.js'

const router = Router()

// ── Public (static / named paths first) ──────────────────────
router.get('/',          pgController.list)
router.get('/featured',  pgController.getFeatured)
router.post('/inquiries', pgController.submitInquiry)

// ── Localities (public dropdown) ─────────────────────────────
router.get('/meta/localities', async (req, res) => {
  try {
    const { college } = req.query
    const localities = await prisma.locality.findMany({
      where: {
        isActive: true,
        ...(college ? { nearbyColleges: { has: college } } : {}),
      },
      select: { id: true, name: true, nearbyColleges: true },
      orderBy: { name: 'asc' },
    })
    return ok(res, { localities })
  } catch (e) { return Errors.server(res) }
})

// ── Popular Localities (homepage section) ────────────────────
router.get('/meta/popular-localities', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 8, 20)

    const localities = await prisma.locality.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        city: true,
        photoUrl: true,
        pgs: {
          where: { status: 'APPROVED' },
          select: {
            id: true,
            photos: {
              where: { isCover: true },
              select: { url: true },
              take: 1,
            },
          },
        },
      },
    })

    const sorted = localities
      .map(loc => ({
        id:       loc.id,
        name:     loc.name,
        city:     loc.city,
        pgCount:  loc.pgs.length,
        // Prefer locality's own curated photo, then fall back to a PG cover photo
        coverUrl: loc.photoUrl
          ?? loc.pgs.find(pg => pg.photos?.[0]?.url)?.photos?.[0]?.url
          ?? null,
      }))
      .filter(loc => loc.pgCount > 0)
      .sort((a, b) => b.pgCount - a.pgCount)
      .slice(0, limit)

    return ok(res, { localities: sorted })
  } catch (e) { console.error('[popular-localities]', e); return Errors.server(res) }
})

// ── Owner ─────────────────────────────────────────────────────
router.get('/owner/my-pgs',         requireRole('OWNER', 'ADMIN'), pgController.ownerList)
router.post('/owner/create',         requireRole('OWNER', 'ADMIN'), pgController.ownerCreate)
router.get('/owner/:id/rooms',       requireRole('OWNER', 'ADMIN'), pgController.ownerGetRooms)
router.put('/owner/:id/rooms',       requireRole('OWNER', 'ADMIN'), pgController.ownerUpdateRooms)
router.get('/owner/:id',             requireRole('OWNER', 'ADMIN'), pgController.ownerGet)
router.put('/owner/:id',             requireRole('OWNER', 'ADMIN'), pgController.ownerUpdate)
router.delete('/owner/:id',          requireRole('OWNER', 'ADMIN'), pgController.ownerDelete)

// ── Admin ─────────────────────────────────────────────────────
router.get('/admin/all',       requireRole('ADMIN'), pgController.adminList)
router.patch('/admin/:id/action', requireRole('ADMIN'), pgController.adminAction)

// ── Dynamic slug routes LAST (catch-all — must be after all static paths) ────
router.get('/:slug',     pgController.getBySlug)
router.get('/:slug/reviews',  reviewController.list)
router.post('/:slug/reviews', requireStudent, reviewController.create)

export default router
