import { Router } from 'express'
import { ownerController } from '../controllers/owner.controller.js'
import { requireRole } from '../middleware/auth.js'
import { prisma } from '../config/prisma.js'
import { ok, Errors } from '../utils/response.js'

const router = Router()
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// All owner routes require OWNER or ADMIN role
router.use(requireRole('OWNER', 'ADMIN'))

// Tenants
router.get('/tenants',              ownerController.getTenants)
router.post('/tenants',             ownerController.addTenant)
router.patch('/tenants/:id',        ownerController.updateTenant)
router.patch('/tenants/:id/vacate', ownerController.vacateTenant)

// Inquiries (student queries for owner's PGs)
router.get('/inquiries',            ownerController.getInquiries)

// Rent Payments
router.get('/rent',              ownerController.getRentPayments)
router.post('/rent',             ownerController.updateRentPayment)
router.post('/rent/generate',    ownerController.generateMonthlyRent)

// Notes
router.get('/notes',             ownerController.getNotes)
router.post('/notes',            ownerController.createNote)
router.put('/notes/:id',         ownerController.updateNote)
router.delete('/notes/:id',      ownerController.deleteNote)
router.patch('/notes/:id/pin',   ownerController.togglePin)

// ─── Maintenance Tickets ──────────────────────────────────────
// GET  /api/owner/maintenance         — list all tickets for owner's PGs
router.get('/maintenance', async (req, res) => {
  try {
    const { status, pgId } = req.query
    const where = {
      ownerId: req.user.userId,
      ...(status ? { status } : {}),
      ...(pgId   ? { pgId   } : {}),
    }
    const tickets = await prisma.maintenanceTicket.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true, title: true, description: true, roomNumber: true,
        status: true, priority: true, createdAt: true, updatedAt: true,
        pg: { select: { id: true, name: true } },
      },
    })
    return ok(res, { tickets })
  } catch (e) { console.error('[owner maintenance GET]', e); return Errors.server(res) }
})

// POST /api/owner/maintenance         — create a new ticket
router.post('/maintenance', async (req, res) => {
  try {
    const { pgId, title, description, roomNumber, priority = 'NORMAL' } = req.body
    if (!pgId?.trim())  return Errors.validation(res, 'pgId is required.')
    if (!title?.trim()) return Errors.validation(res, 'Title is required.')
    if (!UUID_REGEX.test(pgId)) return Errors.validation(res, 'Invalid pgId.')

    // Verify ownership
    const pg = await prisma.pg.findFirst({ where: { id: pgId, ownerId: req.user.userId } })
    if (!pg) return Errors.notFound(res, 'PG')

    const VALID_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT']
    const ticket = await prisma.maintenanceTicket.create({
      data: {
        pgId,
        ownerId:     req.user.userId,
        title:       title.trim(),
        description: description?.trim() || null,
        roomNumber:  roomNumber?.trim()   || null,
        priority:    VALID_PRIORITIES.includes(priority) ? priority : 'NORMAL',
      },
    })
    return ok(res, { ticket }, 201)
  } catch (e) { console.error('[owner maintenance POST]', e); return Errors.server(res) }
})

// PATCH /api/owner/maintenance/:id    — update status or priority
router.patch('/maintenance/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.validation(res, 'Invalid ticket ID.')

    const existing = await prisma.maintenanceTicket.findFirst({ where: { id, ownerId: req.user.userId } })
    if (!existing) return Errors.notFound(res, 'Ticket')

    const { status, priority, title, description, roomNumber } = req.body
    const VALID_STATUSES   = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']
    const VALID_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT']
    const data = {}
    if (status     && VALID_STATUSES.includes(status))     data.status     = status
    if (priority   && VALID_PRIORITIES.includes(priority)) data.priority   = priority
    if (title      !== undefined) data.title       = title?.trim()
    if (description !== undefined) data.description = description?.trim() || null
    if (roomNumber  !== undefined) data.roomNumber  = roomNumber?.trim()  || null

    const ticket = await prisma.maintenanceTicket.update({ where: { id }, data })
    return ok(res, { ticket })
  } catch (e) { console.error('[owner maintenance PATCH]', e); return Errors.server(res) }
})

// DELETE /api/owner/maintenance/:id   — remove a ticket
router.delete('/maintenance/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return Errors.validation(res, 'Invalid ticket ID.')
    const count = await prisma.maintenanceTicket.deleteMany({ where: { id, ownerId: req.user.userId } })
    if (!count.count) return Errors.notFound(res, 'Ticket')
    return ok(res, { message: 'Ticket deleted.' })
  } catch (e) { console.error('[owner maintenance DELETE]', e); return Errors.server(res) }
})

export default router

