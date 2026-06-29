/**
 * Manual mock for src/config/prisma.js
 *
 * Every Prisma method used in controllers is replaced with a vi.fn() so tests
 * can control what the "database" returns without any real connection.
 *
 * Usage in a test file:
 *   vi.mock('#prisma', () => import('../__mocks__/prisma.js'))
 *   import { prismaMock } from '../__mocks__/prisma.js'
 */
import { vi } from 'vitest'

const makeModel = () => ({
  findFirst:  vi.fn(),
  findUnique: vi.fn(),
  findMany:   vi.fn(),
  create:     vi.fn(),
  update:     vi.fn(),
  upsert:     vi.fn(),
  delete:     vi.fn(),
  deleteMany: vi.fn(),
  createMany: vi.fn(),
  count:      vi.fn(),
  aggregate:  vi.fn(),
})

export const prismaMock = {
  user:          makeModel(),
  pg:            makeModel(),
  room:          makeModel(),
  review:        makeModel(),
  studentLead:   makeModel(),
  savedPg:       makeModel(),
  contactReveal: makeModel(),
  locality:      makeModel(),
  inquiry:       makeModel(),
  tenant:        makeModel(),
  rentPayment:   makeModel(),
  note:          makeModel(),

  $transaction: vi.fn(async (queries) => {
    // Execute each query in sequence (mirrors Prisma interactive transactions)
    if (Array.isArray(queries)) return Promise.all(queries)
    return queries(prismaMock)
  }),
  $disconnect: vi.fn(),
}

// Re-export as { prisma } — matches what controllers import
export const prisma = prismaMock
