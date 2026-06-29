import { prisma } from '../config/prisma.js'

export const tenantRepo = {
  async findByOwner(ownerId, pgId) {
    return prisma.tenant.findMany({
      where: { ownerId, ...(pgId && { pgId }), status: 'ACTIVE' },
      select: { id: true, name: true, phone: true, roomType: true, roomNumber: true, rentAmount: true, depositPaid: true, dueDateDay: true, moveInDate: true, status: true, pg: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },   // newest tenants first → correct Recent Tenants order
    })
  },
  async findOwnerTenantById(id, ownerId) {
    return prisma.tenant.findFirst({ where: { id, ownerId } })
  },
  async create(ownerId, data) {
    return prisma.tenant.create({
      data: { ownerId, pgId: data.pgId, name: data.name.trim(), phone: data.phone, roomType: data.roomType, roomNumber: data.roomNumber?.trim(), rentAmount: data.rentAmount, depositPaid: data.depositPaid ?? 0, dueDateDay: data.dueDateDay, moveInDate: new Date(data.moveInDate) },
    })
  },
  async vacate(id, ownerId) {
    return prisma.tenant.updateMany({ where: { id, ownerId }, data: { status: 'VACATED', moveOutDate: new Date() } })
  },
  async update(id, ownerId, data) {
    const clean = {}
    if (data.name)       clean.name       = data.name.trim()
    if (data.phone)      clean.phone      = data.phone
    if (data.roomNumber !== undefined) clean.roomNumber = data.roomNumber?.trim()
    if (data.rentAmount) clean.rentAmount = data.rentAmount
    if (data.dueDateDay) clean.dueDateDay = data.dueDateDay
    return prisma.tenant.updateMany({ where: { id, ownerId }, data: clean })
  },
}


export const rentRepo = {
  async findByMonthYear(ownerId, month, year, pgId) {
    return prisma.rentPayment.findMany({
      where: { ownerId, month, year, ...(pgId && { pgId }) },
      select: { id: true, month: true, year: true, rentDue: true, amountPaid: true, balance: true, status: true, paidDate: true, paymentMethod: true, note: true, tenant: { select: { id: true, name: true, roomNumber: true, roomType: true, phone: true } } },
      orderBy: { tenant: { name: 'asc' } },
    })
  },
  // additionalPayment is what the tenant paid THIS time.
  // We accumulate it on top of any existing amountPaid for the month.
  async upsert(ownerId, tenantId, { month, year, amountPaid: additionalPayment, paymentMethod, note, rentDue }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.rentPayment.findUnique({
        where: { tenantId_month_year: { tenantId, month, year } },
      })
      const totalPaid = (existing?.amountPaid ?? 0) + additionalPayment
      const balance   = Math.max(0, rentDue - totalPaid)
      const status    = totalPaid === 0 ? 'UNPAID' : balance === 0 ? 'PAID' : 'PARTIAL'

      if (existing) {
        return tx.rentPayment.update({
          where: { tenantId_month_year: { tenantId, month, year } },
          data:  { amountPaid: totalPaid, balance, status,
                   paymentMethod: paymentMethod ?? 'CASH',
                   paidDate: totalPaid > 0 ? new Date() : null,
                   note: note?.trim() ?? existing.note },
        })
      } else {
        const pgId = (await tx.tenant.findUnique({ where: { id: tenantId }, select: { pgId: true } }))?.pgId
        return tx.rentPayment.create({
          data: { tenantId, ownerId, month, year, rentDue,
                  amountPaid: totalPaid, balance, status,
                  paymentMethod: paymentMethod ?? 'CASH',
                  paidDate: totalPaid > 0 ? new Date() : null,
                  note: note?.trim(), pgId },
        })
      }
    })
  },
  async createMonthlyRecords(ownerId, month, year) {
    const tenants = await prisma.tenant.findMany({ where: { ownerId, status: 'ACTIVE' }, select: { id: true, pgId: true, rentAmount: true } })
    await prisma.rentPayment.createMany({
      skipDuplicates: true,
      data: tenants.map(t => ({ tenantId: t.id, pgId: t.pgId, ownerId, month, year, rentDue: t.rentAmount, amountPaid: 0, balance: t.rentAmount, status: 'UNPAID' })),
    })
    return tenants.length
  },
}

export const notesRepo = {
  async findByOwner(ownerId) {
    return prisma.ownerNote.findMany({
      where: { ownerId },
      select: { id: true, title: true, body: true, tags: true, isPinned: true, createdAt: true, updatedAt: true },
      orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
    })
  },
  async findById(id, ownerId) {
    return prisma.ownerNote.findFirst({ where: { id, ownerId } })
  },
  async create(ownerId, { title, body, tags, pgId, isPinned }) {
    return prisma.ownerNote.create({ data: { ownerId, pgId: pgId ?? null, title: title?.trim(), body: body.trim(), tags: tags ?? [], isPinned: isPinned ?? false } })
  },
  async update(id, ownerId, { title, body, tags, isPinned }) {
    return prisma.ownerNote.updateMany({ where: { id, ownerId }, data: { title: title?.trim(), body: body?.trim(), tags, isPinned } })
  },
  async delete(id, ownerId) {
    return prisma.ownerNote.deleteMany({ where: { id, ownerId } })
  },
  async togglePin(id, ownerId) {
    const note = await prisma.ownerNote.findFirst({ where: { id, ownerId }, select: { isPinned: true } })
    if (!note) return null
    return prisma.ownerNote.update({ where: { id }, data: { isPinned: !note.isPinned } })
  },
}
