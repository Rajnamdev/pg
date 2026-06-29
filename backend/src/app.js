import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import morgan from 'morgan'

import authRoutes    from './routes/auth.routes.js'
import pgRoutes      from './routes/pg.routes.js'
import ownerRoutes   from './routes/owner.routes.js'
import adminRoutes   from './routes/admin.routes.js'
import studentRoutes from './routes/student.routes.js'


const app = express()

// ─── Request Logger ─────────────────────────────────────────
app.use(morgan('dev'))                        // Logs: METHOD /path STATUS ms

// ─── Security Middleware ─────────────────────────────────────
app.use(helmet())
const allowedOrigins = [
  (process.env.CLIENT_URL || 'http://localhost:3001').replace(/"/g, ''),
  'http://localhost:3000',
  'http://localhost:3001',
]
app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true)
    cb(new Error(`CORS: origin ${origin} not allowed`))
  },
  credentials: true,
}))

// ─── Rate Limiting ───────────────────────────────────────────
const generalLimit  = rateLimit({ windowMs: 15 * 60 * 1000, max: 500, message: { success: false, error: 'Too many requests.' } })
const authLimit     = rateLimit({ windowMs: 15 * 60 * 1000, max: 10,  message: { success: false, error: 'Too many login attempts. Try after 15 minutes.' } })
const inquiryLimit  = rateLimit({ windowMs: 15 * 60 * 1000, max: 50,  message: { success: false, error: 'Too many inquiry submissions. Try again in 15 minutes.' } })
const otpLimit      = rateLimit({ windowMs: 15 * 60 * 1000, max: 5,   message: { success: false, error: 'Too many OTP attempts. Try again in 15 minutes.' } })

app.use(generalLimit)
app.use('/api/auth/login',           authLimit) // Brute-force protection
app.use('/api/auth/register',        authLimit) // Registration spam protection
app.use('/api/pgs/inquiries',        inquiryLimit) // Inquiry spam protection
app.use('/api/student/otp',          authLimit) // OTP request spam protection
app.use('/api/student/verify',       otpLimit)  // OTP brute-force protection (5 attempts/15min)

// ─── Body Parsing ────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }))        // Large enough for normal payloads; images must use Cloudinary multipart
app.use(express.urlencoded({ limit: '2mb', extended: true }))
app.use(cookieParser())                       // Parse HttpOnly cookies

// ─── Routes ──────────────────────────────────────────────────
app.use('/api/auth',    authRoutes)
app.use('/api/pgs',     pgRoutes)
app.use('/api/owner',   ownerRoutes)
app.use('/api/admin',   adminRoutes)
app.use('/api/student', studentRoutes)


// ─── API Root Info ───────────────────────────────────────────
app.get('/api', (req, res) => res.json({
  success: true,
  message: '🏠 BhopalPG API',
  version: '1.0.0',
  endpoints: {
    auth: [
      'GET  /api/auth/me          — Get current logged-in user',
      'POST /api/auth/login       — Login (email + password)',
      'POST /api/auth/register    — Register as a PG owner',
      'DELETE /api/auth/logout    — Logout (clears cookie)',
    ],
    public: [
      'GET  /api/pgs                    — List all approved PGs (filters: locality, gender, maxPrice, search, page)',
      'GET  /api/pgs/featured           — List featured PGs',
      'GET  /api/pgs/meta/localities    — All localities with nearby colleges',
      'GET  /api/pgs/:slug              — Get single PG by slug (e.g. green-palace-pg-mp-nagar)',
      'POST /api/pgs/inquiries          — Submit student inquiry for a PG',
    ],
    owner: [
      'GET    /api/owner/tenants             — List own active tenants',
      'POST   /api/owner/tenants             — Add a new tenant',
      'PATCH  /api/owner/tenants/:id         — Update tenant details',
      'PATCH  /api/owner/tenants/:id/vacate  — Mark tenant as vacated',
      'GET    /api/owner/rent                — Rent tracker (month + year params)',
      'POST   /api/owner/rent               — Record rent payment',
      'POST   /api/owner/rent/generate      — Generate monthly rent records',
      'GET    /api/owner/inquiries           — Student inquiries for owner PGs',
      'GET    /api/owner/notes               — Owner notepad entries',
      'POST   /api/owner/notes              — Add a note',
      'PUT    /api/owner/notes/:id          — Update a note',
      'DELETE /api/owner/notes/:id          — Delete a note',
      'PATCH  /api/owner/notes/:id/pin      — Toggle pin on note',
      'GET    /api/pgs/owner/my-pgs         — Owner PG listings',
      'POST   /api/pgs/owner/create         — Add new PG',
      'PUT    /api/pgs/owner/:id            — Update own PG',
      'DELETE /api/pgs/owner/:id            — Delete own PG (PENDING/REJECTED only)',
    ],
    student: [
      'POST /api/student/otp        — Request OTP login (email + optional name/phone)',
      'POST /api/student/verify     — Verify OTP and get session cookie',
      'POST /api/student/logout     — Logout student',
      'GET  /api/student/me         — Get current student session',
      'POST /api/student/reveal     — Reveal owner contact (logs to contact_reveals)',
      'POST /api/student/saved      — Toggle save/unsave a PG',
      'GET  /api/student/saved      — Get saved PGs list',
    ],
    admin: [
      'GET   /api/admin/dashboard          — Stats + recent activity',
      'GET   /api/admin/owners             — List all owners (with PG + tenant counts)',
      'PATCH /api/admin/owners/:id         — Update owner status (ACTIVE or SUSPENDED)',
      'GET   /api/admin/inquiries          — All student inquiries system-wide (paginated)',
      'PATCH /api/admin/inquiries/:id/read — Mark inquiry as read',
      'GET   /api/admin/student-leads      — All registered students (OTP fields excluded)',
      'GET   /api/admin/contact-reveals    — All contact reveal events (paginated)',
      'GET   /api/pgs/admin/all            — All PGs regardless of status',
      'PATCH /api/pgs/admin/:id/action     — Approve / reject / suspend / feature a PG',
    ],
    system: [
      'GET /health — Server health check',
    ],
  },
}))


// ─── Silence favicon noise ───────────────────────────────────
app.get('/favicon.ico', (req, res) => res.status(204).end())

// ─── Health Check ────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }))

// ─── 404 Handler ─────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ success: false, error: `Route ${req.method} ${req.path} not found.` }))

// ─── Global Error Handler ────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err)
  res.status(500).json({ success: false, error: 'Something went wrong. Please try again.' })
})

export default app
