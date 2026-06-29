import { Router } from 'express'
import { studentController } from '../controllers/student.controller.js'
import { requireStudent } from '../middleware/auth.js'

const router = Router()

// Authentication
router.post('/otp',          studentController.requestOtp)
router.post('/verify',       studentController.verifyOtp)
router.post('/logout',       studentController.logout)
router.get('/me',            requireStudent, studentController.getMe)

// Interactions
router.post('/reveal',       requireStudent, studentController.revealContact)
router.post('/saved',        requireStudent, studentController.toggleSavePg)
router.get('/saved',         requireStudent, studentController.getSavedPgs)

export default router