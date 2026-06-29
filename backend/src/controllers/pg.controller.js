import slugify from 'slugify'
import { pgRepo } from '../repositories/pg.repository.js'
import { prisma } from '../config/prisma.js'
import { validatePgCreate, validateInquiry } from '../validators/index.js'
import { ok, fail, Errors } from '../utils/response.js'
import { uploadToCloudinary } from '../utils/cloudinary.js'


const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG_REGEX = /^[a-z0-9-]+$/

const processPhotos = async (photos) => {
  if (!Array.isArray(photos)) return []
  return Promise.all(
    photos.map(async (p) => {
      if (p.url && p.url.startsWith('data:image/')) {
        const uploadedUrl = await uploadToCloudinary(p.url)
        return { ...p, url: uploadedUrl }
      }
      return p
    })
  )
}

export const pgController = {
  // ── Public ──────────────────────────────────────────────

  async list(req, res) {
    try {
      const { locality, gender, maxPrice, q, page, limit, ac, wifi, food, roomType } = req.query
      const valid = { BOYS: 1, GIRLS: 1, BOTH: 1 }
      const result = await pgRepo.findAll({
        localityId: locality,
        genderType: valid[gender] ? gender : undefined,
        maxPrice:   maxPrice ? Math.min(Number(maxPrice), 100000) : undefined,
        search:     q?.trim().slice(0, 100),
        page:       Math.max(1, Number(page) || 1),
        limit:      Math.min(48, Number(limit) || 24),
        ac:         ac === 'true' ? true : undefined,
        wifi:       wifi === 'true' ? true : undefined,
        food:       food === 'true' ? true : undefined,
        roomType:   ['SINGLE','DOUBLE','TRIPLE'].includes(roomType) ? roomType : undefined,
      })
      return ok(res, result)
    } catch (e) { console.error('[list pgs]', e); return Errors.server(res) }
  },

  async getBySlug(req, res) {
    try {
      const { slug } = req.params
      if (!SLUG_REGEX.test(slug)) return Errors.notFound(res, 'PG')
      const pg = await pgRepo.findBySlug(slug)
      if (!pg) return Errors.notFound(res, 'PG')
      pgRepo.incrementViews(pg.id)
      return ok(res, { pg })
    } catch (e) { console.error('[get pg]', e); return Errors.server(res) }
  },

  async getFeatured(req, res) {
    try {
      const pgs = await pgRepo.findFeatured()
      return ok(res, { pgs })
    } catch (e) { return Errors.server(res) }
  },

  async submitInquiry(req, res) {
    try {
      const { pgId, studentName, studentPhone, studentEmail, message, contactedVia } = req.body
      if (!pgId || !UUID_REGEX.test(pgId)) return Errors.validation(res, 'Invalid PG reference.')
      const valErr = validateInquiry({ studentName, studentPhone, studentEmail, message })
      if (valErr) return Errors.validation(res, valErr)
      const pg = await prisma.pg.findFirst({ where: { id: pgId, status: 'APPROVED' }, select: { id: true } })
      if (!pg) return Errors.notFound(res, 'PG')
      const inquiry = await prisma.inquiry.create({
        data: { pgId, studentName: studentName.trim(), studentPhone: studentPhone ?? null, studentEmail: studentEmail?.toLowerCase().trim() ?? null, message: message?.trim().slice(0, 500) ?? null, contactedVia: ['FORM','WHATSAPP','CALL'].includes(contactedVia) ? contactedVia : 'FORM' },
        select: { id: true, createdAt: true },
      })
      return ok(res, { inquiry }, 201)
    } catch (e) { console.error('[inquiry]', e); return Errors.server(res) }
  },

  // ── Owner ────────────────────────────────────────────────

  async ownerList(req, res) {
    try {
      const pgs = await pgRepo.findByOwner(req.user.userId)
      return ok(res, { pgs })
    } catch (e) { return Errors.server(res) }
  },

  async ownerCreate(req, res) {
    try {
      const valErr = validatePgCreate(req.body)
      if (valErr) return Errors.validation(res, valErr)
      
      let processedPhotos = []
      if (req.body.photos) {
        try {
          processedPhotos = await processPhotos(req.body.photos)
        } catch (uploadErr) {
          return Errors.validation(res, 'Failed to upload one or more images to Cloudinary.')
        }
      }

      const slug = slugify(`${req.body.name} bhopal`, { lower: true, strict: true }) + '-' + Date.now().toString(36)
      const pg   = await pgRepo.create(req.user.userId, { ...req.body, photos: processedPhotos, slug })
      return ok(res, { pg }, 201)
    } catch (e) { console.error('[create pg]', e); return Errors.server(res) }
  },

  async ownerGet(req, res) {
    try {
      const { id } = req.params
      if (!UUID_REGEX.test(id)) return Errors.notFound(res, 'PG')
      const pg = await pgRepo.findOwnerPgById(id, req.user.userId)
      if (!pg) return Errors.notFound(res, 'PG')
      return ok(res, { pg })
    } catch (e) { console.error('[owner get pg]', e); return Errors.server(res) }
  },

  async ownerUpdate(req, res) {
    try {
      const { id } = req.params
      if (!UUID_REGEX.test(id)) return Errors.notFound(res, 'PG')

      let processedPhotos = []
      if (req.body.photos) {
        try {
          processedPhotos = await processPhotos(req.body.photos)
        } catch (uploadErr) {
          return Errors.validation(res, 'Failed to upload one or more images to Cloudinary.')
        }
      }

      const updated = await pgRepo.update(id, req.user.userId, { ...req.body, photos: processedPhotos })
      if (updated.count === 0) return Errors.notFound(res, 'PG')
      const pg = await pgRepo.findOwnerPgById(id, req.user.userId)
      return ok(res, { pg })
    } catch (e) { return Errors.server(res) }
  },

  async ownerGetRooms(req, res) {
    try {
      const { id } = req.params
      if (!UUID_REGEX.test(id)) return Errors.notFound(res, 'PG')
      // Verify ownership first
      const pg = await prisma.pg.findFirst({
        where: { id, ownerId: req.user.userId },
        select: { id: true },
      })
      if (!pg) return Errors.notFound(res, 'PG')
      const rooms = await prisma.room.findMany({
        where: { pgId: id },
        select: { id: true, type: true, pricePerMonth: true, depositAmount: true, totalBeds: true, availableBeds: true, isAvailable: true },
        orderBy: { type: 'asc' },
      })
      return ok(res, { rooms })
    } catch (e) { console.error('[owner get rooms]', e); return Errors.server(res) }
  },

  async ownerUpdateRooms(req, res) {
    try {
      const { id } = req.params
      if (!UUID_REGEX.test(id)) return Errors.notFound(res, 'PG')
      const { rooms } = req.body
      if (!Array.isArray(rooms) || rooms.length === 0)
        return Errors.validation(res, 'At least one room is required.')
      // Verify ownership
      const pg = await prisma.pg.findFirst({
        where: { id, ownerId: req.user.userId },
        select: { id: true },
      })
      if (!pg) return Errors.notFound(res, 'PG')
      // Preprocess rooms to handle NaN, negative, and missing values
      const normalizedRooms = rooms.map(r => {
        const totalBeds = Math.max(1, Math.floor(Number(r.totalBeds)) || 1)
        
        let availableBeds
        if (r.availableBeds === undefined || r.availableBeds === null || r.availableBeds === '') {
          availableBeds = totalBeds
        } else {
          const parsed = Math.floor(Number(r.availableBeds))
          if (isNaN(parsed)) {
            availableBeds = 0
          } else if (parsed < 0) {
            availableBeds = 0
          } else {
            availableBeds = parsed
          }
        }

        return {
          ...r,
          totalBeds,
          availableBeds
        }
      })

      // Validate room fields
      for (const r of normalizedRooms) {
        if (!['SINGLE','DOUBLE','TRIPLE','QUAD'].includes(r.type))
          return Errors.validation(res, `Invalid room type: ${r.type}`)
        if (Number(r.pricePerMonth) < 0)
          return Errors.validation(res, 'Price cannot be negative.')
        if (Number(r.totalBeds) < 1)
          return Errors.validation(res, 'Total beds must be at least 1.')
        if (Number(r.availableBeds) < 0 || Number(r.availableBeds) > Number(r.totalBeds))
          return Errors.validation(res, 'Available beds must be between 0 and total beds.')
      }

      // Replace all rooms atomically
      const safeInt = (val, fallback = 0) => {
        const n = Math.floor(Number(val))
        return Number.isFinite(n) ? Math.max(0, n) : fallback
      }
      await prisma.$transaction([
        prisma.room.deleteMany({ where: { pgId: id } }),
        prisma.room.createMany({
          data: normalizedRooms.map(r => {
            return {
              pgId:          id,
              type:          r.type,
              pricePerMonth: safeInt(r.pricePerMonth, 0),
              depositAmount: safeInt(r.depositAmount, 0),
              totalBeds:     r.totalBeds,
              availableBeds: r.availableBeds,
              isAvailable:   r.isAvailable === true || r.isAvailable === 'true',
            }
          }),
        }),
      ])
      const updatedRooms = await prisma.room.findMany({
        where: { pgId: id },
        select: { id: true, type: true, pricePerMonth: true, depositAmount: true, totalBeds: true, availableBeds: true, isAvailable: true },
        orderBy: { type: 'asc' },
      })
      return ok(res, { rooms: updatedRooms })
    } catch (e) { console.error('[owner update rooms]', e); return Errors.server(res) }
  },

  async ownerDelete(req, res) {
    try {
      const { id } = req.params
      if (!UUID_REGEX.test(id)) return Errors.notFound(res, 'PG')
      // First verify the PG exists and is owned by this user
      const pg = await prisma.pg.findFirst({ where: { id, ownerId: req.user.userId }, select: { id: true, status: true } })
      if (!pg) return Errors.notFound(res, 'PG')
      // Only PENDING or REJECTED PGs can be self-deleted; APPROVED/SUSPENDED must go via admin
      if (!['PENDING', 'REJECTED'].includes(pg.status)) {
        return fail(res, 'Only PENDING or REJECTED listings can be deleted. Contact support to remove an approved listing.', 403)
      }
      await pgRepo.deleteOwnerPg(id, req.user.userId)
      return ok(res, { message: 'PG listing deleted successfully.' })
    } catch (e) { console.error('[delete pg]', e); return Errors.server(res) }
  },

  // ── Admin ────────────────────────────────────────────────

  async adminList(req, res) {
    try {
      const { status, page } = req.query
      const result = await pgRepo.findAllAdmin({ status, page: Number(page) || 1 })
      return ok(res, result)
    } catch (e) { return Errors.server(res) }
  },

  async adminAction(req, res) {
    try {
      const { id }            = req.params
      const { action, reason } = req.body
      if (!UUID_REGEX.test(id)) return Errors.notFound(res, 'PG')
      const allowed = ['approve', 'reject', 'suspend', 'feature', 'unfeature']
      if (!allowed.includes(action)) return Errors.validation(res, `Invalid action. Must be one of: ${allowed.join(', ')}`)
      let pg
      if (action === 'approve')    pg = await pgRepo.approve(id)
      if (action === 'reject')     pg = await pgRepo.reject(id, reason)
      if (action === 'suspend')    pg = await pgRepo.suspend(id)
      if (action === 'feature')    pg = await pgRepo.setFeatured(id, true)
      if (action === 'unfeature')  pg = await pgRepo.setFeatured(id, false)
      
      // Log the admin action to DB
      await prisma.auditLog.create({
        data: {
          adminId: req.user.userId,
          action: action.toUpperCase(),
          targetType: 'PG',
          targetId: id,
          reason: reason || null,
        }
      })

      return ok(res, { pg, action })
    } catch (e) { console.error('[admin action pg]', e); return Errors.server(res) }
  },
}
