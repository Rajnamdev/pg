# BhopalPG — Platform

A monorepo with two independent apps:

```
/pg
├── backend/     ← Express.js REST API  (runs on port 5000)
│   └── prisma/  ← Database schema & migrations
└── frontend/    ← Next.js UI           (runs on port 3000)
```

---

## 🚀 How to Run

### Backend (Terminal 1)
```bash
cd backend
npm run dev
# → http://localhost:5000/api
```

### Frontend (Terminal 2)
```bash
cd frontend
npm run dev
# → http://localhost:3000
```

---

## 🗄️ Database Commands
Run these from the **`backend/`** directory:

```bash
# Create all tables (first time setup)
npx prisma migrate dev --name init

# Fill with demo data
node prisma/seed.js

# Open visual DB browser
npx prisma studio
```

---

## 🔑 Demo Login Credentials

| Role  | Email                   | Password           |
|-------|-------------------------|--------------------|
| Admin | admin@bhopalpg.in       | Admin@BhopalPG2026 |
| Owner | ramesh.pg@gmail.com     | Owner@123          |
| Owner | sunita.pg@gmail.com     | Owner@123          |

---

## 📁 Full Directory Structure

```
pg/
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma              ← 15-table DB schema
│   │   ├── seed.js                    ← Demo data
│   │   └── migrations/
│   ├── src/
│   │   ├── config/
│   │   │   └── prisma.js          ← DB connection
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── pg.controller.js
│   │   │   ├── review.controller.js
│   │   │   ├── student.controller.js
│   │   │   └── owner.controller.js
│   │   ├── middleware/
│   │   │   └── auth.js            ← JWT + role guard
│   │   ├── repositories/
│   │   │   ├── auth.repository.js
│   │   │   ├── pg.repository.js
│   │   │   └── owner.repository.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── pg.routes.js
│   │   │   ├── student.routes.js
│   │   │   ├── owner.routes.js
│   │   │   └── admin.routes.js
│   │   ├── services/
│   │   │   └── auth.service.js
│   │   ├── validators/
│   │   │   └── index.js
│   │   ├── utils/
│   │   │   ├── response.js
│   │   │   ├── email.js
│   │   │   └── cloudinary.js
│   │   ├── app.js                 ← Express app
│   │   └── server.js              ← Entry point
│   ├── .env
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── (public)/          ← Student pages
    │   │   │   ├── pgs/[slug]/    ← PG detail
    │   │   │   ├── search/        ← Search results
    │   │   │   └── student/saved/ ← Saved listings
    │   │   ├── (owner)/           ← Owner dashboard
    │   │   │   ├── dashboard/
    │   │   │   ├── pgs/add/
    │   │   │   ├── tenants/
    │   │   │   └── notes/
    │   │   ├── (admin)/           ← Admin panel
    │   │   │   ├── dashboard/
    │   │   │   ├── pgs/
    │   │   │   └── owners/
    │   │   ├── auth/
    │   │   │   ├── login/
    │   │   │   └── register/
    │   │   ├── layout.js
    │   │   ├── page.js            ← Home page
    │   │   └── globals.css        ← Design system
    │   ├── components/
    │   │   ├── layout/            ← Navbar, BottomNav, Footer
    │   │   ├── ui/                ← Button, Input, Modal etc.
    │   │   ├── pg/                ← PgCard, PgDetail, Filters
    │   │   ├── owner/             ← RentTracker, Notepad
    │   │   └── admin/             ← AdminStats, ApprovalCard
    │   ├── hooks/
    │   │   ├── useAuth.js         ← Owner/admin session
    │   │   └── useStudentAuth.js  ← Student OTP session
    │   └── lib/
    │       └── api.js             ← Backend API client
    ├── public/
    │   └── hero-character-v4.png  ← Hero illustration
    ├── .env.local
    └── package.json
```
```

---

## 🔌 Backend API Endpoints

### Public
| Method | Route                              | Description            |
|--------|------------------------------------|------------------------|
| GET    | /api/pgs                           | List approved PGs      |
| GET    | /api/pgs/featured                  | Featured PGs           |
| GET    | /api/pgs/:slug                     | PG detail              |
| GET    | /api/pgs/meta/localities           | All localities         |
| GET    | /api/pgs/meta/popular-localities   | Popular localities     |
| GET    | /api/pgs/:slug/reviews             | PG reviews             |
| POST   | /api/pgs/inquiries                 | Submit inquiry         |

### Auth
| Method | Route                | Description     |
|--------|----------------------|-----------------|
| POST   | /api/auth/register   | Register owner  |
| POST   | /api/auth/login      | Login           |
| DELETE | /api/auth/logout     | Logout          |
| GET    | /api/auth/me         | Current session |

### Owner (requires login)
| Method | Route                      | Description          |
|--------|----------------------------|----------------------|
| GET    | /api/pgs/owner/my-pgs      | My PG listings       |
| POST   | /api/pgs/owner/create      | Create listing       |
| PUT    | /api/pgs/owner/:id         | Update listing       |
| GET    | /api/owner/tenants         | My tenants           |
| POST   | /api/owner/tenants         | Add tenant           |
| DELETE | /api/owner/tenants/:id     | Vacate tenant        |
| GET    | /api/owner/rent            | Rent payments        |
| POST   | /api/owner/rent            | Record payment       |
| POST   | /api/owner/rent/generate   | Auto-create month    |
| GET    | /api/owner/notes           | My notes             |
| POST   | /api/owner/notes           | Create note          |
| PUT    | /api/owner/notes/:id       | Update note          |
| DELETE | /api/owner/notes/:id       | Delete note          |
| PATCH  | /api/owner/notes/:id/pin   | Toggle pin           |

### Admin (requires ADMIN role)
| Method | Route                        | Description          |
|--------|------------------------------|----------------------|
| GET    | /api/admin/dashboard         | Platform stats       |
| GET    | /api/pgs/admin/all           | All PG listings      |
| PATCH  | /api/pgs/admin/:id/action    | Approve/reject PG    |
| GET    | /api/admin/owners            | All owners           |
| PATCH  | /api/admin/owners/:id        | Suspend/activate     |

---

## 🔒 Security Features
- HttpOnly JWT cookies (XSS-proof)
- bcrypt password hashing (cost 12)
- Timing-safe login (prevents user enumeration)
- Rate limiting on auth routes (10 req/15min)
- Helmet security headers
- CORS restricted to frontend origin only
- All owner queries scoped by ownerId
- UUID & slug validation before DB queries
- OTP generated with `crypto.randomInt` (CSPRNG) and bcrypt-hashed before DB storage
- JWT_SECRET missing in production causes immediate process exit (fail-fast)
