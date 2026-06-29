import { Router }    from 'express'
import { requireRole } from '../middleware/auth.js'
import { adminRepo }   from '../repositories/auth.repository.js'
import { ok, Errors }  from '../utils/response.js'
import { prisma }      from '../config/prisma.js'

const router = Router()
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// All admin routes require ADMIN role
router.use(requireRole('ADMIN'))

// Dashboard stats
router.get('/dashboard', async (req, res) => {
  try {
    const [stats, recentActivity] = await Promise.all([adminRepo.getStats(), adminRepo.getRecentActivity()])
    return ok(res, { stats, recentActivity })
  } catch (e) { console.error('[admin dashboard]', e); return Errors.server(res) }
})

// All inquiries (paginated)
router.get('/inquiries', async (req, res) => {
  try {
    const page  = Math.max(1, Number(req.query.page) || 1)
    const limit = 25
    const [inquiries, total] = await Promise.all([
      prisma.inquiry.findMany({
        select: {
          id: true, studentName: true, studentPhone: true, studentEmail: true,
          message: true, contactedVia: true, status: true, createdAt: true,
          pg: { select: { id: true, name: true, owner: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.inquiry.count(),
    ])
    return ok(res, { inquiries, total, pages: Math.ceil(total / limit), page })
  } catch (e) { console.error('[admin inquiries]', e); return Errors.server(res) }
})

// Mark inquiry as seen (status: NEW → SEEN)
router.patch('/inquiries/:id/read', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.notFound(res, 'Inquiry')
    await prisma.inquiry.update({ where: { id }, data: { status: 'SEEN' } })
    return ok(res, { message: 'Marked as seen.' })
  } catch (e) { return Errors.server(res) }
})

// Review moderation routes
router.get('/reviews', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = 25
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        select: {
          id: true,
          rating: true,
          comment: true,
          isApproved: true,
          studentName: true,
          createdAt: true,
          pg: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.review.count(),
    ])
    return ok(res, { reviews, total, pages: Math.ceil(total / limit), page })
  } catch (e) { console.error('[admin reviews]', e); return Errors.server(res) }
})

router.patch('/reviews/:id/approve', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.validation(res, 'Invalid review ID format.')
    await prisma.review.update({
      where: { id },
      data: { isApproved: true },
    })
    return ok(res, { message: 'Review approved successfully.' })
  } catch (e) { console.error('[admin review approve]', e); return Errors.server(res) }
})

router.delete('/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.validation(res, 'Invalid review ID format.')
    await prisma.review.delete({ where: { id } })
    return ok(res, { message: 'Review deleted successfully.' })
  } catch (e) { console.error('[admin review delete]', e); return Errors.server(res) }
})

// Locality CRUD routes
router.get('/localities', async (req, res) => {
  try {
    const localities = await prisma.locality.findMany({
      orderBy: { name: 'asc' },
    })
    return ok(res, { localities })
  } catch (e) { console.error('[admin localities list]', e); return Errors.server(res) }
})

router.post('/localities', async (req, res) => {
  try {
    const { name, city, photoUrl, nearbyColleges, isActive } = req.body
    if (!name || !name.trim()) return Errors.validation(res, 'Locality name is required.')
    
    // Process nearby colleges array
    let colleges = []
    if (Array.isArray(nearbyColleges)) {
      colleges = nearbyColleges.map(c => c.trim()).filter(Boolean)
    } else if (typeof nearbyColleges === 'string') {
      colleges = nearbyColleges.split(',').map(c => c.trim()).filter(Boolean)
    }

    const locality = await prisma.locality.create({
      data: {
        name: name.trim(),
        city: city?.trim() || 'Bhopal',
        photoUrl: photoUrl?.trim() || null,
        nearbyColleges: colleges,
        isActive: isActive !== false,
      }
    })
    return ok(res, { locality }, 201)
  } catch (e) { console.error('[admin locality create]', e); return Errors.server(res) }
})

router.put('/localities/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.validation(res, 'Invalid locality ID format.')
    const { name, city, photoUrl, nearbyColleges, isActive } = req.body
    if (!name || !name.trim()) return Errors.validation(res, 'Locality name is required.')

    let colleges = []
    if (Array.isArray(nearbyColleges)) {
      colleges = nearbyColleges.map(c => c.trim()).filter(Boolean)
    } else if (typeof nearbyColleges === 'string') {
      colleges = nearbyColleges.split(',').map(c => c.trim()).filter(Boolean)
    }

    const locality = await prisma.locality.update({
      where: { id },
      data: {
        name: name.trim(),
        city: city?.trim() || 'Bhopal',
        photoUrl: photoUrl?.trim() || null,
        nearbyColleges: colleges,
        isActive: isActive !== false,
      }
    })
    return ok(res, { locality })
  } catch (e) { console.error('[admin locality update]', e); return Errors.server(res) }
})

router.patch('/localities/:id/toggle-status', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.validation(res, 'Invalid locality ID format.')
    
    const existing = await prisma.locality.findUnique({
      where: { id },
      select: { isActive: true },
    })
    if (!existing) return Errors.notFound(res, 'Locality')

    const locality = await prisma.locality.update({
      where: { id },
      data: { isActive: !existing.isActive }
    })
    return ok(res, { locality })
  } catch (e) { console.error('[admin locality toggle status]', e); return Errors.server(res) }
})

// All owners (paginated)
router.get('/owners', async (req, res) => {
  try {
    const page   = Math.max(1, Number(req.query.page) || 1)
    const result = await adminRepo.getAllOwners(page)
    return ok(res, result)
  } catch (e) { console.error('[admin owners]', e); return Errors.server(res) }
})

// Approve or Suspend owner
router.patch('/owners/:id', async (req, res) => {
  try {
    const { id }     = req.params
    const { status } = req.body
    if (!UUID_REGEX.test(id))                           return Errors.validation(res, 'Invalid owner ID format.')
    if (!['ACTIVE', 'SUSPENDED'].includes(status))      return Errors.validation(res, 'Status must be ACTIVE or SUSPENDED.')
    const owner = await adminRepo.updateOwnerStatus(id, status)
    
    // Log the admin action to DB
    await prisma.auditLog.create({
      data: {
        adminId: req.user.userId,
        action: status === 'ACTIVE' ? 'APPROVED' : 'SUSPENDED',
        targetType: 'OWNER',
        targetId: id,
      }
    })

    return ok(res, { owner })
  } catch (e) { console.error('[admin owner update]', e); return Errors.server(res) }
})

// All student leads — OTP fields excluded for security
router.get('/student-leads', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = 25
    const [leads, total] = await Promise.all([
      prisma.studentLead.findMany({
        select: { id: true, name: true, email: true, phone: true, createdAt: true, updatedAt: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.studentLead.count(),
    ])
    return ok(res, { leads, total, pages: Math.ceil(total / limit), page })
  } catch (e) { console.error('[admin student-leads]', e); return Errors.server(res) }
})

// All contact reveals
router.get('/contact-reveals', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = 25
    const [reveals, total] = await Promise.all([
      prisma.contactReveal.findMany({
        select: {
          id: true, createdAt: true,
          student: { select: { id: true, name: true, phone: true, email: true } },
          pg: { select: { id: true, name: true, owner: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.contactReveal.count(),
    ])
    return ok(res, { reveals, total, pages: Math.ceil(total / limit), page })
  } catch (e) { console.error('[admin contact-reveals]', e); return Errors.server(res) }
})

// ─── Review Moderation ────────────────────────────────────────────────────────
// GET /api/admin/reviews?status=pending|approved|all
router.get('/reviews', async (req, res) => {
  try {
    const { status = 'pending', page: rawPage = 1 } = req.query
    const page  = Math.max(1, Number(rawPage))
    const limit = 25
    const where = status === 'pending'
      ? { isApproved: false }
      : status === 'approved'
        ? { isApproved: true }
        : {}  // 'all'

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        select: {
          id: true, studentName: true, rating: true, comment: true,
          isApproved: true, createdAt: true,
          pg: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.review.count({ where }),
    ])
    return ok(res, { reviews, total, pages: Math.ceil(total / limit), page })
  } catch (e) { console.error('[admin reviews]', e); return Errors.server(res) }
})

// PATCH /api/admin/reviews/:id/action  body: { action: 'approve' | 'reject' }
router.patch('/reviews/:id/action', async (req, res) => {
  try {
    const { id }     = req.params
    const { action } = req.body
    if (!UUID_REGEX.test(id))                     return Errors.validation(res, 'Invalid review ID.')
    if (!['approve', 'reject'].includes(action))  return Errors.validation(res, 'Action must be approve or reject.')

    if (action === 'approve') {
      const review = await prisma.review.update({ where: { id }, data: { isApproved: true } })
      return ok(res, { review, message: 'Review approved.' })
    } else {
      await prisma.review.delete({ where: { id } })
      return ok(res, { message: 'Review rejected and removed.' })
    }
  } catch (e) { console.error('[admin review action]', e); return Errors.server(res) }
})

// ─── Locality CRUD ────────────────────────────────────────────────────────────
// GET /api/admin/localities
router.get('/localities', async (req, res) => {
  try {
    const localities = await prisma.locality.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true, name: true, city: true, isActive: true,
        nearbyColleges: true, photoUrl: true,
        _count: { select: { pgs: true } },
      },
    })
    return ok(res, { localities })
  } catch (e) { console.error('[admin localities GET]', e); return Errors.server(res) }
})

// POST /api/admin/localities
router.post('/localities', async (req, res) => {
  try {
    const { name, city = 'Bhopal', nearbyColleges = [], photoUrl } = req.body
    if (!name?.trim()) return Errors.validation(res, 'Locality name is required.')
    const colleges = Array.isArray(nearbyColleges)
      ? nearbyColleges.map(c => String(c).trim()).filter(Boolean)
      : []
    const locality = await prisma.locality.create({
      data: { name: name.trim(), city, nearbyColleges: colleges, photoUrl: photoUrl || null },
    })
    return ok(res, { locality }, 201)
  } catch (e) { console.error('[admin locality create]', e); return Errors.server(res) }
})

// PATCH /api/admin/localities/:id
router.patch('/localities/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.validation(res, 'Invalid locality ID.')
    const { name, city, nearbyColleges, photoUrl, isActive } = req.body
    const data = {}
    if (name !== undefined)           data.name           = String(name).trim()
    if (city !== undefined)           data.city           = String(city).trim()
    if (photoUrl !== undefined)       data.photoUrl       = photoUrl || null
    if (isActive !== undefined)       data.isActive       = Boolean(isActive)
    if (nearbyColleges !== undefined) {
      data.nearbyColleges = Array.isArray(nearbyColleges)
        ? nearbyColleges.map(c => String(c).trim()).filter(Boolean)
        : []
    }
    const locality = await prisma.locality.update({ where: { id }, data })
    return ok(res, { locality })
  } catch (e) { console.error('[admin locality update]', e); return Errors.server(res) }
})

// DELETE /api/admin/localities/:id  (soft-delete: sets isActive=false)
router.delete('/localities/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.validation(res, 'Invalid locality ID.')
    await prisma.locality.update({ where: { id }, data: { isActive: false } })
    return ok(res, { message: 'Locality deactivated.' })
  } catch (e) { console.error('[admin locality delete]', e); return Errors.server(res) }
})

// GET /api/admin/audit-logs            — paginated list of audit entries
router.get('/audit-logs', async (req, res) => {
  try {
    const page  = Math.max(1, Number(req.query.page) || 1)
    const limit = 20
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          action: true,
          targetType: true,
          targetId: true,
          reason: true,
          createdAt: true,
          admin: { select: { name: true, email: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditLog.count()
    ])

    // Resolve target details dynamically depending on targetType (PG or OWNER)
    const logsWithTargets = await Promise.all(logs.map(async log => {
      let targetName = 'Unknown'
      if (log.targetType === 'PG') {
        const pg = await prisma.pg.findUnique({ where: { id: log.targetId }, select: { name: true } })
        if (pg) targetName = pg.name
      } else if (log.targetType === 'OWNER') {
        const user = await prisma.user.findUnique({ where: { id: log.targetId }, select: { name: true } })
        if (user) targetName = user.name
      }
      return { ...log, targetName }
    }))

    return ok(res, { logs: logsWithTargets, total, pages: Math.ceil(total / limit), page })
  } catch (e) { console.error('[admin audit logs]', e); return Errors.server(res) }
})

export default router
