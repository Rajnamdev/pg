import { prisma } from '../config/prisma.js'
import { ok, fail, Errors } from '../utils/response.js'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG_REGEX = /^[a-z0-9-]+$/

export const reviewController = {
  // GET /api/pgs/:slug/reviews — public, returns only approved reviews
  async list(req, res) {
    try {
      const { slug } = req.params
      if (!SLUG_REGEX.test(slug)) return Errors.notFound(res, 'PG')

      const pg = await prisma.pg.findUnique({
        where: { slug },
        select: { id: true, status: true },
      })
      if (!pg || pg.status !== 'APPROVED') return Errors.notFound(res, 'PG')

      const reviews = await prisma.review.findMany({
        where: { pgId: pg.id, isApproved: true },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          studentName: true,
          rating: true,
          comment: true,
          createdAt: true,
        },
      })

      const avgRating =
        reviews.length > 0
          ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
          : null

      return ok(res, { reviews, avgRating, total: reviews.length })
    } catch (e) {
      console.error('[review list]', e)
      return Errors.server(res)
    }
  },

  // POST /api/pgs/:slug/reviews — requireStudent
  async create(req, res) {
    try {
      const { slug } = req.params
      if (!SLUG_REGEX.test(slug)) return Errors.notFound(res, 'PG')

      const { rating, comment } = req.body

      // Validate rating
      const ratingNum = Number(rating)
      if (!ratingNum || ratingNum < 1 || ratingNum > 5 || !Number.isInteger(ratingNum)) {
        return Errors.validation(res, 'Rating must be a whole number between 1 and 5.')
      }

      // Validate comment length
      const trimmedComment = comment?.trim()?.slice(0, 1000) ?? null

      const pg = await prisma.pg.findUnique({
        where: { slug },
        select: { id: true, status: true },
      })
      if (!pg || pg.status !== 'APPROVED') return Errors.notFound(res, 'PG')

      // Prevent the same student from submitting multiple reviews for the same PG
      // (DB-level @@unique([studentId, pgId]) backs this up as a hard constraint)
      const existingReview = await prisma.review.findFirst({
        where: { pgId: pg.id, studentId: req.student.studentId },
      })
      if (existingReview) {
        return res.status(409).json({
          success: false,
          error: 'You have already submitted a review for this PG.',
        })
      }

      const review = await prisma.review.create({
        data: {
          pgId:        pg.id,
          studentId:   req.student.studentId,
          studentName: req.student.name,
          rating:      ratingNum,
          comment:     trimmedComment,
          isApproved:  false, // requires admin moderation before going live
        },
        select: { id: true, studentName: true, rating: true, comment: true, createdAt: true },
      })

      return ok(res, { review, message: 'Review submitted! It will appear once approved by our team.' }, 201)
    } catch (e) {
      console.error('[review create]', e)
      return Errors.server(res)
    }
  },
}
