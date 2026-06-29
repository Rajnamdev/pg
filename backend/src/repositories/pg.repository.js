import { prisma } from '../config/prisma.js'
import { getNearbyIds } from '../config/nearby-localities.js'

// ── Helpers ──────────────────────────────────────────────────
/**
 * Safely convert a value to a non-negative integer.
 * Returns `fallback` (default 0) when the result is NaN or not finite.
 * Note: ?? (nullish coalescing) does NOT filter NaN — Number('bad') === NaN,
 * and NaN ?? 0 still returns NaN. This helper fixes that.
 */
const safeRoomInt = (val, fallback = 0) => {
  const n = Math.floor(Number(val))
  return Number.isFinite(n) ? Math.max(0, n) : fallback
}
// Whitelist amenity fields (must match Prisma Amenity model)
const AMENITY_KEYS = ['wifi','foodIncluded','ac','geyser','laundry','parking','cctv','gym','studyRoom','powerBackup','water24hr','lift','tv']
const filterAmenities = (obj = {}) =>
  Object.fromEntries(AMENITY_KEYS.filter(k => k in obj).map(k => [k, Boolean(obj[k])]))

// Map form field names → PgRule DB field names
const filterRules = (obj = {}) => {
  const out = {}
  // Direct mappings (same name in form and DB)
  for (const k of ['smokingAllowed','drinkingAllowed','cookingAllowed','visitorsAllowed','curfewTime']) {
    if (k in obj) out[k] = obj[k]
  }
  // Field name translations
  if ('gateClosingTime' in obj) out['curfewTime']      = obj['gateClosingTime']
  if ('guestsAllowed'   in obj) out['visitorsAllowed'] = Boolean(obj['guestsAllowed'])
  return out
}

const PG_SELECT = {
  id: true, name: true, slug: true, description: true,
  address: true, city: true, pincode: true,
  latitude: true, longitude: true,
  genderType: true, platformContact: true,
  isFeatured: true, viewsCount: true, status: true, createdAt: true,
  locality: { select: { id: true, name: true, nearbyColleges: true } },
  owner:    { select: { name: true } },            // phone intentionally excluded from public view
  rooms:    { select: { id: true, type: true, pricePerMonth: true, availableBeds: true, totalBeds: true, depositAmount: true, isAvailable: true } },
  amenities: true,
  rules:    true,
  photos:   { select: { url: true, altText: true, isCover: true, sortOrder: true }, orderBy: { sortOrder: 'asc' } },
  reviews:  { where: { isApproved: true }, select: { rating: true, comment: true, studentName: true, createdAt: true }, take: 10, orderBy: { createdAt: 'desc' } },
  _count:   { select: { inquiries: true } },
}

// Owner-scoped select adds the fields owners legitimately need to see
const PG_OWNER_SELECT = {
  ...PG_SELECT,
  ownerContact: true,
  owner: { select: { name: true, phone: true } },
}

export const pgRepo = {
  async findAll({ localityId, genderType, maxPrice, search, page = 1, limit = 24, ac, wifi, food, roomType } = {}) {
    const baseWhere = {
      status: 'APPROVED',
      ...(genderType && { genderType }),
      ...(maxPrice   && { rooms: { some: { pricePerMonth: { lte: maxPrice }, isAvailable: true } } }),
      ...(roomType   && { rooms: { some: { type: roomType, isAvailable: true } } }),
      ...(search && { OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
        { locality: { name: { contains: search, mode: 'insensitive' } } },
      ]}),
      ...((ac || wifi || food) && { amenities: {
        ...(ac   && { ac: true }),
        ...(wifi && { wifi: true }),
        ...(food && { foodIncluded: true }),
      }}),
    }

    // ── If locality selected, try exact match first ──────────────────────────
    if (localityId) {
      const exactWhere = { ...baseWhere, localityId }
      const [pgs, total] = await Promise.all([
        prisma.pg.findMany({ where: exactWhere, select: PG_SELECT, orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }], skip: (page - 1) * limit, take: limit }),
        prisma.pg.count({ where: exactWhere }),
      ])

      // ── Nearby fallback: always attach nearby results ──────────────────────
      const nearbyIds = getNearbyIds(localityId)
      let nearbyPgs = []
      if (nearbyIds.length > 0) {
         const nearbyWhere = { ...baseWhere, localityId: { in: nearbyIds } }
        // Exclude PGs already in main result
        const existingIds = pgs.map(p => p.id)
        nearbyPgs = await prisma.pg.findMany({
          where: { ...nearbyWhere, id: { notIn: existingIds.length ? existingIds : ['__none__'] } },
          select: PG_SELECT,
          orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
          take: 12,
        })
      }

      return { pgs, total, pages: Math.ceil(total / limit) || 1, page, limit, nearbyPgs }
    }

    // ── No locality — return all ─────────────────────────────────────────────
    const [pgs, total] = await Promise.all([
      prisma.pg.findMany({ where: baseWhere, select: PG_SELECT, orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }], skip: (page - 1) * limit, take: limit }),
      prisma.pg.count({ where: baseWhere }),
    ])
    return { pgs, total, pages: Math.ceil(total / limit) || 1, page, limit, nearbyPgs: [] }
  },

  async findBySlug(slug) {
    return prisma.pg.findFirst({ where: { slug, status: 'APPROVED' }, select: PG_SELECT })
  },

  async findFeatured(limit = 6) {
    return prisma.pg.findMany({ where: { status: 'APPROVED', isFeatured: true }, select: PG_SELECT, take: limit })
  },


  async incrementViews(id) {
    return prisma.pg.update({ where: { id }, data: { viewsCount: { increment: 1 } } }).catch(() => {})
  },

  // Owner scoped
  async findByOwner(ownerId) {
    return prisma.pg.findMany({
      where: { ownerId },
      select: { ...PG_OWNER_SELECT, status: true, rejectionReason: true, _count: { select: { inquiries: true } } },
      orderBy: { createdAt: 'desc' },
    })
  },

  async findOwnerPgById(id, ownerId) {
    return prisma.pg.findFirst({ where: { id, ownerId }, select: { ...PG_OWNER_SELECT, status: true, ownerId: true } })
  },

  async create(ownerId, data) {
    const pg = await prisma.pg.create({
      data: {
        ownerId,
        name:         data.name.trim(),
        slug:         data.slug,
        description:  data.description?.trim(),
        address:      data.address?.trim(),
        localityId:   data.localityId || undefined,
        city:         data.city || 'Bhopal',
        genderType:   data.genderType,
        ownerContact: data.ownerContact,
        status:       'PENDING',
      },
    })

    // Create rooms if provided
    if (Array.isArray(data.rooms) && data.rooms.length > 0) {
      await prisma.room.createMany({
        data: data.rooms.map(r => ({
          pgId:          pg.id,
          type:          r.type || 'SINGLE',
          pricePerMonth: safeRoomInt(r.pricePerMonth, 0),
          depositAmount: safeRoomInt(r.depositAmount, 0),
          totalBeds:     Math.max(1, safeRoomInt(r.totalBeds, 1)),
          availableBeds: (() => {
            const total = Math.max(1, safeRoomInt(r.totalBeds, 1))
            const avail = (r.availableBeds === undefined || r.availableBeds === null)
              ? total
              : safeRoomInt(r.availableBeds, 0)
            return Math.min(avail, total)
          })(),
          isAvailable:   r.isAvailable !== false,
        })),
      })
    }

    // Create photos if provided
    if (Array.isArray(data.photos) && data.photos.length > 0) {
      await prisma.pgPhoto.createMany({
        data: data.photos.map((p, index) => ({
          pgId:      pg.id,
          url:       p.url,
          altText:   p.altText || `${pg.name} photo`,
          isCover:   p.isCover === true,
          sortOrder: p.sortOrder ?? index,
        })),
      })
    }

    // Upsert amenities (merge provided keys onto defaults)
    await prisma.amenity.upsert({
      where:  { pgId: pg.id },
      create: { pgId: pg.id, ...filterAmenities(data.amenities) },
      update: filterAmenities(data.amenities),
    })

    // Upsert house rules
    await prisma.pgRule.upsert({
      where:  { pgId: pg.id },
      create: { pgId: pg.id, ...filterRules(data.rules) },
      update: filterRules(data.rules),
    })

    return pg
  },

  async update(id, ownerId, data) {
    // Verify ownership & update basic fields
    const count = await prisma.pg.updateMany({
      where: { id, ownerId },
      data: {
        name:         data.name?.trim(),
        description:  data.description?.trim(),
        address:      data.address?.trim(),
        city:         data.city || 'Bhopal',
        genderType:   data.genderType,
        ownerContact: data.ownerContact,
        localityId:   data.localityId || undefined,
        pincode:      data.pincode,
      },
    })
    if (!count.count) return count   // PG not found / not owned

    // Replace rooms: delete old → insert new
    if (Array.isArray(data.rooms) && data.rooms.length > 0) {
      await prisma.room.deleteMany({ where: { pgId: id } })
      await prisma.room.createMany({
        data: data.rooms.map(r => ({
          pgId:          id,
          type:          r.type || 'SINGLE',
          pricePerMonth: safeRoomInt(r.pricePerMonth, 0),
          depositAmount: safeRoomInt(r.depositAmount, 0),
          totalBeds:     Math.max(1, safeRoomInt(r.totalBeds, 1)),
          availableBeds: (() => {
            const total = Math.max(1, safeRoomInt(r.totalBeds, 1))
            const avail = (r.availableBeds === undefined || r.availableBeds === null)
              ? total
              : safeRoomInt(r.availableBeds, 0)
            return Math.min(avail, total)
          })(),
          isAvailable:   r.isAvailable !== false && r.isAvailable !== 'false',
        })),
      })
    }

    // Replace photos: delete old → insert new
    if (Array.isArray(data.photos)) {
      await prisma.pgPhoto.deleteMany({ where: { pgId: id } })
      if (data.photos.length > 0) {
        await prisma.pgPhoto.createMany({
          data: data.photos.map((p, index) => ({
            pgId:      id,
            url:       p.url,
            altText:   p.altText || `${data.name || 'pg'} photo`,
            isCover:   p.isCover === true || p.isCover === 'true',
            sortOrder: p.sortOrder ?? index,
          })),
        })
      }
    }

    // Upsert amenities
    if (data.amenities) {
      await prisma.amenity.upsert({
        where:  { pgId: id },
        create: { pgId: id, ...filterAmenities(data.amenities) },
        update: filterAmenities(data.amenities),
      })
    }

    // Upsert house rules
    if (data.rules) {
      await prisma.pgRule.upsert({
        where:  { pgId: id },
        create: { pgId: id, ...filterRules(data.rules) },
        update: filterRules(data.rules),
      })
    }

    return count
  },

  async deleteOwnerPg(id, ownerId) {
    // Only allow delete if PG is PENDING or REJECTED — APPROVED/SUSPENDED must be admin-managed
    return prisma.pg.deleteMany({ where: { id, ownerId, status: { in: ['PENDING', 'REJECTED'] } } })
  },

  // Admin
  async findAllAdmin({ status, page = 1, limit = 20 } = {}) {
    const where = status ? { status } : {}
    const [pgs, total] = await Promise.all([
      prisma.pg.findMany({
        where, take: limit, skip: (page - 1) * limit, orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, slug: true, status: true, genderType: true, createdAt: true, isFeatured: true, viewsCount: true, owner: { select: { name: true, email: true, phone: true } }, locality: { select: { name: true } }, _count: { select: { inquiries: true } } },
      }),
      prisma.pg.count({ where }),
    ])
    return { pgs, total, pages: Math.ceil(total / limit) }
  },

  async approve(id)           { return prisma.pg.update({ where: { id }, data: { status: 'APPROVED', rejectionReason: null } }) },
  async reject(id, reason)    { return prisma.pg.update({ where: { id }, data: { status: 'REJECTED', rejectionReason: reason?.trim() ?? 'Does not meet guidelines.' } }) },
  async suspend(id)           { return prisma.pg.update({ where: { id }, data: { status: 'SUSPENDED' } }) },
  async setFeatured(id, val)  { return prisma.pg.update({ where: { id }, data: { isFeatured: val } }) },
}
