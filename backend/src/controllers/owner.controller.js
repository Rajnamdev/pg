import { tenantRepo, rentRepo, notesRepo } from '../repositories/owner.repository.js'
import { validateTenant, validateNote } from '../validators/index.js'
import { ok, Errors } from '../utils/response.js'
import { prisma } from '../config/prisma.js'

// Accept any non-empty ID string — seeded data may use non-UUID formats like 'tenant-rahul-001'
const ID_REGEX = /^[\w-]{1,64}$/

export const ownerController = {
  // ── Tenants ─────────────────────────────────────────────

  async getTenants(req, res) {
    try {
      const { pgId } = req.query
      const tenants = await tenantRepo.findByOwner(req.user.userId, pgId)
      return ok(res, { tenants })
    } catch (e) { return Errors.server(res) }
  },

  async addTenant(req, res) {
    try {
      const valErr = validateTenant(req.body)
      if (valErr) return Errors.validation(res, valErr)
      const pg = await prisma.pg.findFirst({ where: { id: req.body.pgId, ownerId: req.user.userId }, select: { id: true } })
      if (!pg) return Errors.notFound(res, 'PG')
      const tenant = await tenantRepo.create(req.user.userId, req.body)
      return ok(res, { tenant }, 201)
    } catch (e) { console.error('[add tenant]', e); return Errors.server(res) }
  },

  async getInquiries(req, res) {
    try {
      const page  = Math.max(1, Number(req.query.page) || 1)
      const limit = 25
      const [inquiries, total] = await Promise.all([
        prisma.inquiry.findMany({
          where: { pg: { ownerId: req.user.userId } },
          select: {
            id: true, studentName: true, studentPhone: true, studentEmail: true,
            message: true, contactedVia: true, status: true, createdAt: true,
            pg: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.inquiry.count({ where: { pg: { ownerId: req.user.userId } } }),
      ])
      return ok(res, { inquiries, total, pages: Math.ceil(total / limit), page })
    } catch (e) { console.error('[owner inquiries]', e); return Errors.server(res) }
  },

  async vacateTenant(req, res) {
    try {
      const { id } = req.params
      if (!ID_REGEX.test(id)) return Errors.notFound(res, 'Tenant')
      const result = await tenantRepo.vacate(id, req.user.userId)
      if (result.count === 0) return Errors.notFound(res, 'Tenant')
      return ok(res, { message: 'Tenant marked as vacated.' })
    } catch (e) { return Errors.server(res) }
  },

  async updateTenant(req, res) {
    try {
      const { id } = req.params
      if (!ID_REGEX.test(id)) return Errors.notFound(res, 'Tenant')
      const { name, phone, roomNumber, rentAmount, dueDateDay } = req.body
      if (rentAmount !== undefined && (Number(rentAmount) < 100 || Number(rentAmount) > 100000))
        return Errors.validation(res, 'Rent must be between ₹100 and ₹1,00,000.')
      const result = await tenantRepo.update(id, req.user.userId, { name, phone, roomNumber, rentAmount: rentAmount ? Number(rentAmount) : undefined, dueDateDay: dueDateDay ? Number(dueDateDay) : undefined })
      if (result.count === 0) return Errors.notFound(res, 'Tenant')
      return ok(res, { message: 'Tenant updated.' })
    } catch (e) { console.error('[update tenant]', e); return Errors.server(res) }
  },

  // ── Rent Payments ────────────────────────────────────────

  async getRentPayments(req, res) {
    try {
      const { month, year, pgId } = req.query
      const m = Number(month) || new Date().getMonth() + 1
      const y = Number(year)  || new Date().getFullYear()
      const payments = await rentRepo.findByMonthYear(req.user.userId, m, y, pgId)
      return ok(res, { payments, month: m, year: y })
    } catch (e) { return Errors.server(res) }
  },

  async updateRentPayment(req, res) {
    try {
      const { tenantId, month, year, amountPaid, paymentMethod, note } = req.body
      if (!tenantId || !ID_REGEX.test(tenantId)) return Errors.validation(res, 'Invalid tenant.')
      // Verify tenant belongs to owner
      const tenant = await tenantRepo.findOwnerTenantById(tenantId, req.user.userId)
      if (!tenant) return Errors.notFound(res, 'Tenant')
      const payment = await rentRepo.upsert(req.user.userId, tenantId, { month, year, amountPaid: Number(amountPaid), paymentMethod, note, rentDue: tenant.rentAmount })
      return ok(res, { payment })
    } catch (e) { console.error('[rent payment]', e); return Errors.server(res) }
  },

  async generateMonthlyRent(req, res) {
    try {
      const { month, year } = req.body
      const count = await rentRepo.createMonthlyRecords(req.user.userId, month, year)
      return ok(res, { message: `Created ${count} rent records for ${month}/${year}.`, count })
    } catch (e) { return Errors.server(res) }
  },

  // ── Notes ────────────────────────────────────────────────

  async getNotes(req, res) {
    try {
      const notes = await notesRepo.findByOwner(req.user.userId)
      return ok(res, { notes })
    } catch (e) { return Errors.server(res) }
  },

  async createNote(req, res) {
    try {
      const valErr = validateNote(req.body)
      if (valErr) return Errors.validation(res, valErr)
      const note = await notesRepo.create(req.user.userId, req.body)
      return ok(res, { note }, 201)
    } catch (e) { return Errors.server(res) }
  },

  async updateNote(req, res) {
    try {
      const { id } = req.params
      if (!ID_REGEX.test(id)) return Errors.notFound(res, 'Note')
      const valErr = validateNote(req.body)
      if (valErr) return Errors.validation(res, valErr)
      const result = await notesRepo.update(id, req.user.userId, req.body)
      if (result.count === 0) return Errors.notFound(res, 'Note')
      return ok(res, { message: 'Note updated.' })
    } catch (e) { return Errors.server(res) }
  },

  async deleteNote(req, res) {
    try {
      const { id } = req.params
      if (!ID_REGEX.test(id)) return Errors.notFound(res, 'Note')
      await notesRepo.delete(id, req.user.userId)
      return ok(res, { message: 'Note deleted.' })
    } catch (e) { return Errors.server(res) }
  },

  async togglePin(req, res) {
    try {
      const { id } = req.params
      if (!ID_REGEX.test(id)) return Errors.notFound(res, 'Note')
      const note = await notesRepo.togglePin(id, req.user.userId)
      if (!note) return Errors.notFound(res, 'Note')
      return ok(res, { note })
    } catch (e) { return Errors.server(res) }
  },
}
