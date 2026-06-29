import { jwtVerify } from 'jose'
import { Errors } from '../utils/response.js'
import { prisma } from '../config/prisma.js'

import { JWT_SECRET_BYTES } from '../config/jwt.js'

const JWT_SECRET = JWT_SECRET_BYTES

// Verify JWT from HttpOnly cookie and check user status
async function getSession(req) {
  try {
    const token = req.cookies?.bhopalpg_token
    if (!token) return null
    const { payload } = await jwtVerify(token, JWT_SECRET, { algorithms: ['HS256'] })
    if (!payload || !payload.userId) return null

    // Fetch user status from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { status: true }
    })
    if (!user || user.status !== 'ACTIVE') return null

    return { userId: payload.userId, email: payload.email, role: payload.role, name: payload.name }
  } catch {
    return null
  }
}

// Any logged-in user
export async function requireAuth(req, res, next) {
  const session = await getSession(req)
  if (!session) return Errors.unauthorized(res)
  req.user = session
  next()
}

// Specific role(s)
export function requireRole(...roles) {
  return async (req, res, next) => {
    const session = await getSession(req)
    if (!session) return Errors.unauthorized(res)
    if (!roles.includes(session.role)) return Errors.forbidden(res)
    req.user = session
    next()
  }
}

// Optional — attaches user if present, doesn't block if not
export async function optionalAuth(req, res, next) {
  req.user = await getSession(req)
  next()
}

// Verify student session JWT cookie and check student existence
async function getStudentSession(req) {
  try {
    const token = req.cookies?.bhopalpg_student_token
    if (!token) return null
    const { payload } = await jwtVerify(token, JWT_SECRET, { algorithms: ['HS256'] })
    if (!payload || !payload.studentId) return null

    const student = await prisma.studentLead.findUnique({
      where: { id: payload.studentId }
    })
    if (!student) return null

    return { studentId: payload.studentId, email: payload.email, name: payload.name, phone: payload.phone }
  } catch {
    return null
  }
}

export async function requireStudent(req, res, next) {
  const session = await getStudentSession(req)
  if (!session) return Errors.unauthorized(res)
  req.student = session
  next()
}

export async function optionalStudent(req, res, next) {
  req.student = await getStudentSession(req)
  next()
}




