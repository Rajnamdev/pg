import { prisma } from '../config/prisma.js'
import { ok, Errors } from '../utils/response.js'
import { SignJWT } from 'jose'
import { sendOtpEmail } from '../utils/email.js'
import bcrypt from 'bcryptjs'
import { randomInt } from 'crypto'

import { JWT_SECRET_BYTES } from '../config/jwt.js'

const JWT_SECRET = JWT_SECRET_BYTES
const COOKIE_NAME = 'bhopalpg_student_token'

export const studentController = {
  // Request OTP
  async requestOtp(req, res, next) {
    try {
      const { email, name, phone } = req.body
      if (!email) return res.status(400).json({ success: false, error: 'Email is required' })
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return res.status(400).json({ success: false, error: 'Enter a valid email address.' })

      let student = await prisma.studentLead.findUnique({ where: { email } })

      if (!student) {
        // Needs registration if name or phone are missing
        if (!name || !phone) {
          return res.status(202).json({
            success: true,
            needsRegistration: true,
            message: 'Email not registered. Please provide name and phone number.'
          })
        }

        // Basic phone validation
        if (!/^[6-9]\d{9}$/.test(phone))
          return res.status(400).json({ success: false, error: 'Enter a valid 10-digit Indian mobile number.' })

        // Create student lead
        student = await prisma.studentLead.create({
          data: { email, name: name.trim(), phone }
        })
      } else if (name || phone) {
        // Update if provided
        student = await prisma.studentLead.update({
          where: { email },
          data: {
            name: name ? name.trim() : student.name,
            phone: phone || student.phone
          }
        })
      }

      // Generate a cryptographically secure 6-digit OTP and hash it before storage
      const rawOtp = randomInt(100000, 1000000).toString()
      const otpHash = await bcrypt.hash(rawOtp, 10)
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

      await prisma.studentLead.update({
        where: { id: student.id },
        data: { otpCode: otpHash, otpExpiry }
      })

      // Send OTP email (logs to console in dev if no SMTP configured)
      await sendOtpEmail(email, student.name || name || 'Student', rawOtp)

      return res.status(200).json({
        success: true,
        message: 'OTP sent to your email. Please check your inbox (valid for 10 minutes).'
      })
    } catch (err) {
      next(err)
    }
  },

  // Verify OTP
  async verifyOtp(req, res, next) {
    try {
      const { email, otp } = req.body
      if (!email || !otp) {
        return res.status(400).json({ success: false, error: 'Email and OTP are required' })
      }

      const student = await prisma.studentLead.findUnique({ where: { email } })
      if (!student) {
        return res.status(404).json({ success: false, error: 'Student registration not found' })
      }

      const otpValid = student.otpCode ? await bcrypt.compare(otp, student.otpCode) : false
      if (!otpValid) {
        return res.status(400).json({ success: false, error: 'Invalid OTP code' })
      }

      if (student.otpExpiry && new Date() > student.otpExpiry) {
        return res.status(400).json({ success: false, error: 'OTP has expired. Please request a new one.' })
      }

      // Clear OTP immediately after use (prevent replay)
      await prisma.studentLead.update({
        where: { id: student.id },
        data: { otpCode: null, otpExpiry: null }
      })

      // Generate JWT Token
      const token = await new SignJWT({
        studentId: student.id,
        email: student.email,
        name: student.name,
        phone: student.phone
      })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('7d')
        .sign(JWT_SECRET)

      // Set cookie
      res.cookie(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      })

      return res.status(200).json({
        success: true,
        student: {
          id: student.id,
          name: student.name,
          email: student.email,
          phone: student.phone
        }
      })
    } catch (err) {
      next(err)
    }
  },

  // Get current logged in student profile
  async getMe(req, res, next) {
    try {
      if (!req.student) {
        return res.status(401).json({ success: false, error: 'Unauthorized' })
      }
      return res.status(200).json({
        success: true,
        student: req.student
      })
    } catch (err) {
      next(err)
    }
  },

  // Logout student
  async logout(req, res, next) {
    try {
      res.clearCookie(COOKIE_NAME, { path: '/' })
      return res.status(200).json({
        success: true,
        message: 'Logged out successfully'
      })
    } catch (err) {
      next(err)
    }
  },

  // Record contact reveal and return owner phone
  async revealContact(req, res, next) {
    try {
      const { pgId } = req.body
      if (!pgId) return res.status(400).json({ success: false, error: 'PG ID is required' })

      // Only allow revealing contact for APPROVED PGs
      const pg = await prisma.pg.findUnique({
        where: { id: pgId },
        select: { ownerContact: true, status: true }
      })

      if (!pg) {
        return res.status(404).json({ success: false, error: 'PG listing not found' })
      }

      if (pg.status !== 'APPROVED') {
        return res.status(403).json({ success: false, error: 'Contact not available for this listing.' })
      }

      // Log reveal event (each reveal is recorded separately for analytics)
      await prisma.contactReveal.create({
        data: {
          studentId: req.student.studentId,
          pgId
        }
      })

      return res.status(200).json({
        success: true,
        phone: pg.ownerContact
      })
    } catch (err) {
      next(err)
    }
  },

  // Toggle Save PG Bookmark
  async toggleSavePg(req, res, next) {
    try {
      const { pgId } = req.body
      if (!pgId) return res.status(400).json({ success: false, error: 'PG ID is required' })

      const studentId = req.student.studentId

      // Verify the PG exists and is approved before allowing a bookmark
      const pg = await prisma.pg.findUnique({
        where: { id: pgId },
        select: { id: true, status: true },
      })
      if (!pg || pg.status !== 'APPROVED') {
        return res.status(404).json({ success: false, error: 'PG listing not found or not available.' })
      }

      const existing = await prisma.savedPg.findUnique({
        where: {
          studentId_pgId: {
            studentId,
            pgId
          }
        }
      })

      if (existing) {
        await prisma.savedPg.delete({
          where: {
            id: existing.id
          }
        })
        return res.status(200).json({
          success: true,
          saved: false,
          message: 'PG removed from saved list'
        })
      } else {
        await prisma.savedPg.create({
          data: {
            studentId,
            pgId
          }
        })
        return res.status(200).json({
          success: true,
          saved: true,
          message: 'PG saved successfully'
        })
      }
    } catch (err) {
      next(err)
    }
  },

  // Get Bookmarked PGs
  async getSavedPgs(req, res, next) {
    try {
      const studentId = req.student.studentId

      const savedList = await prisma.savedPg.findMany({
        where: { studentId },
        include: {
          pg: {
            include: {
              locality: true,
              rooms: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      const pgs = savedList.map(s => s.pg).filter(Boolean)

      return res.status(200).json({
        success: true,
        savedPgs: pgs
      })
    } catch (err) {
      next(err)
    }
  }
}