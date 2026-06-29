import { prisma } from '../config/prisma.js'

export const authRepo = {
  async findByEmail(email) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { id: true, name: true, email: true, phone: true, role: true, status: true, passwordHash: true },
    })
  },
  async findById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, phone: true, role: true, status: true, profilePhoto: true },
    })
  },
  async create({ name, email, phone, passwordHash }) {
    return prisma.user.create({
      data: { name: name.trim(), email: email.toLowerCase().trim(), phone, passwordHash, role: 'OWNER', status: 'PENDING' },
      select: { id: true, name: true, email: true, phone: true, role: true, status: true },
    })
  },
}

export const adminRepo = {
  async getStats() {
    const [totalPgs, activePgs, pendingPgs, totalOwners, totalInquiries, totalTenants] = await Promise.all([
      prisma.pg.count(),
      prisma.pg.count({ where: { status: 'APPROVED' } }),
      prisma.pg.count({ where: { status: 'PENDING' } }),
      prisma.user.count({ where: { role: 'OWNER' } }),
      prisma.inquiry.count(),
      prisma.tenant.count({ where: { status: 'ACTIVE' } }),
    ])
    return { totalPgs, activePgs, pendingPgs, totalOwners, totalInquiries, totalTenants }
  },

  async getRecentActivity() {
    return prisma.pg.findMany({
      orderBy: { updatedAt: 'desc' }, take: 10,
      select: { id: true, name: true, status: true, updatedAt: true, owner: { select: { name: true } } },
    })
  },

  async getAllOwners(page = 1, limit = 20) {
    const [owners, total] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'OWNER' },
        select: {
          id: true, name: true, email: true, phone: true, status: true, createdAt: true,
          _count: { select: { pgs: true, tenants: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.user.count({ where: { role: 'OWNER' } }),
    ])
    return { owners, total, pages: Math.ceil(total / limit) }
  },

  async updateOwnerStatus(id, status) {
    return prisma.user.update({ where: { id }, data: { status } })
  },
}
