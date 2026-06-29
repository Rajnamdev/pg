import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Starting seed...')

  // ─── 1. Create Localities ─────────────────────────────────
  console.log('📍 Creating localities...')

  const localities = await Promise.all([
    prisma.locality.upsert({
      where: { id: 'loc-mp-nagar' },
      update: {
        photoUrl: '/localities/mp-nagar.jpg',
        nearbyColleges: ['MANIT', 'Barkatullah University', 'IIPS'],
      },
      create: {
        id: 'loc-mp-nagar',
        name: 'MP Nagar',
        city: 'Bhopal',
        photoUrl: '/localities/mp-nagar.jpg',
        nearbyColleges: ['MANIT', 'Barkatullah University', 'IIPS'],
      },
    }),
    prisma.locality.upsert({
      where: { id: 'loc-arera-colony' },
      update: {
        photoUrl: '/localities/arera-colony.jpg',
        nearbyColleges: ['LNCT', 'Oriental College'],
      },
      create: {
        id: 'loc-arera-colony',
        name: 'Arera Colony',
        city: 'Bhopal',
        photoUrl: '/localities/arera-colony.jpg',
        nearbyColleges: ['LNCT', 'Oriental College'],
      },
    }),
    prisma.locality.upsert({
      where: { id: 'loc-kolar-road' },
      update: {
        photoUrl: '/localities/kolar-road.jpg',
        nearbyColleges: ['LNCT', 'Sagar Institute'],
      },
      create: {
        id: 'loc-kolar-road',
        name: 'Kolar Road',
        city: 'Bhopal',
        photoUrl: '/localities/kolar-road.jpg',
        nearbyColleges: ['LNCT', 'Sagar Institute'],
      },
    }),
    prisma.locality.upsert({
      where: { id: 'loc-bhel' },
      update: {
        photoUrl: '/localities/bhel.jpg',
        nearbyColleges: ['MANIT', 'UIT RGPV'],
      },
      create: {
        id: 'loc-bhel',
        name: 'BHEL',
        city: 'Bhopal',
        photoUrl: '/localities/bhel.jpg',
        nearbyColleges: ['MANIT', 'UIT RGPV'],
      },
    }),
    prisma.locality.upsert({
      where: { id: 'loc-habibganj' },
      update: {
        photoUrl: '/localities/habibganj.jpg',
        nearbyColleges: ['IIPS', 'Barkatullah University'],
      },
      create: {
        id: 'loc-habibganj',
        name: 'Habibganj',
        city: 'Bhopal',
        photoUrl: '/localities/habibganj.jpg',
        nearbyColleges: ['IIPS', 'Barkatullah University'],
      },
    }),
    prisma.locality.upsert({
      where: { id: 'loc-shah-jahanabad' },
      update: {
        photoUrl: '/localities/shah-jahanabad.jpg',
        nearbyColleges: ['Govt. Science College', 'MANIT'],
      },
      create: {
        id: 'loc-shah-jahanabad',
        name: 'Shah Jahanabad',
        city: 'Bhopal',
        photoUrl: '/localities/shah-jahanabad.jpg',
        nearbyColleges: ['Govt. Science College', 'MANIT'],
      },
    }),
  ])

  console.log(`✅ ${localities.length} localities created`)

  // ─── 2. Create Admin User ─────────────────────────────────
  console.log('👑 Creating admin user...')

  const adminPassword = await bcrypt.hash('Admin@BhopalPG2026', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@bhopalpg.in' },
    update: {},
    create: {
      name: 'BhopalPG Admin',
      email: 'admin@bhopalpg.in',
      phone: '8976487428',
      passwordHash: adminPassword,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  })

  console.log(`✅ Admin created: ${admin.email}`)

  // ─── 3. Create Demo PG Owners ─────────────────────────────
  console.log('🏠 Creating demo owners...')

  const owner1Password = await bcrypt.hash('Owner@123', 12)
  const owner1 = await prisma.user.upsert({
    where: { email: 'ramesh.pg@gmail.com' },
    update: {},
    create: {
      name: 'Ramesh Sharma',
      email: 'ramesh.pg@gmail.com',
      phone: '9826012345',
      passwordHash: owner1Password,
      role: 'OWNER',
      status: 'ACTIVE',
    },
  })

  const owner2Password = await bcrypt.hash('Owner@123', 12)
  const owner2 = await prisma.user.upsert({
    where: { email: 'sunita.pg@gmail.com' },
    update: {},
    create: {
      name: 'Sunita Verma',
      email: 'sunita.pg@gmail.com',
      phone: '9827054321',
      passwordHash: owner2Password,
      role: 'OWNER',
      status: 'ACTIVE',
    },
  })

  console.log('✅ 2 demo owners created')

  // ─── 4. Create Demo PG Listings ───────────────────────────
  console.log('🏢 Creating demo PG listings...')

  // PG 1 — Boys, MP Nagar
  const pg1 = await prisma.pg.upsert({
    where: { slug: 'green-palace-pg-mp-nagar' },
    update: {},
    create: {
      ownerId: owner1.id,
      name: 'Green Palace PG',
      slug: 'green-palace-pg-mp-nagar',
      description:
        'A comfortable and well-maintained PG for boys near MP Nagar. Clean rooms, home-cooked food, and 24/7 security. Walking distance from MANIT.',
      address: '14, Zone-2, MP Nagar, Bhopal',
      localityId: 'loc-mp-nagar',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462011',
      latitude: 23.2332,
      longitude: 77.4272,
      genderType: 'BOYS',
      ownerContact: '9826012345',
      status: 'APPROVED',
      isFeatured: true,
      viewsCount: 142,
    },
  })

  await prisma.room.createMany({
    skipDuplicates: true,
    data: [
      { pgId: pg1.id, type: 'SINGLE', pricePerMonth: 6500, totalBeds: 3, availableBeds: 2, depositAmount: 13000 },
      { pgId: pg1.id, type: 'DOUBLE', pricePerMonth: 4500, totalBeds: 4, availableBeds: 1, depositAmount: 9000 },
      { pgId: pg1.id, type: 'TRIPLE', pricePerMonth: 3200, totalBeds: 6, availableBeds: 0, depositAmount: 6400, isAvailable: false },
    ],
  })

  await prisma.amenity.upsert({
    where: { pgId: pg1.id },
    update: {},
    create: {
      pgId: pg1.id,
      wifi: true, foodIncluded: true, ac: true, laundry: true,
      geyser: true, cctv: true, water24hr: true, studyRoom: true,
      powerBackup: true,
    },
  })

  await prisma.pgRule.upsert({
    where: { pgId: pg1.id },
    update: {},
    create: {
      pgId: pg1.id,
      curfewTime: '10:00 PM',
      visitorsAllowed: false,
      smokingAllowed: false,
      cookingAllowed: false,
    },
  })

  // PG 2 — Girls, Arera Colony
  const pg2 = await prisma.pg.upsert({
    where: { slug: 'sunrise-girls-pg-arera-colony' },
    update: {},
    create: {
      ownerId: owner2.id,
      name: 'Sunrise Girls PG',
      slug: 'sunrise-girls-pg-arera-colony',
      description:
        'Safe and secure PG exclusively for girls in Arera Colony. Homely environment with delicious meals. CCTV surveillance 24x7. Near LNCT College.',
      address: 'E-7/42, Arera Colony, Bhopal',
      localityId: 'loc-arera-colony',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462016',
      latitude: 23.2156,
      longitude: 77.4356,
      genderType: 'GIRLS',
      ownerContact: '9827054321',
      status: 'APPROVED',
      isFeatured: true,
      viewsCount: 98,
    },
  })

  await prisma.room.createMany({
    skipDuplicates: true,
    data: [
      { pgId: pg2.id, type: 'SINGLE', pricePerMonth: 7000, totalBeds: 2, availableBeds: 1, depositAmount: 14000 },
      { pgId: pg2.id, type: 'DOUBLE', pricePerMonth: 4800, totalBeds: 4, availableBeds: 2, depositAmount: 9600 },
    ],
  })

  await prisma.amenity.upsert({
    where: { pgId: pg2.id },
    update: {},
    create: {
      pgId: pg2.id,
      wifi: true, foodIncluded: true, ac: false, laundry: true,
      geyser: true, cctv: true, water24hr: true,
    },
  })

  await prisma.pgRule.upsert({
    where: { pgId: pg2.id },
    update: {},
    create: {
      pgId: pg2.id,
      curfewTime: '9:00 PM',
      visitorsAllowed: false,
      smokingAllowed: false,
    },
  })

  // PG 3 — Both, Kolar Road
  const pg3 = await prisma.pg.upsert({
    where: { slug: 'star-residency-kolar-road' },
    update: {},
    create: {
      ownerId: owner1.id,
      name: 'Star Residency PG',
      slug: 'star-residency-kolar-road',
      description:
        'Modern PG accommodation for both boys and girls with separate floors. Fully furnished rooms with all amenities.',
      address: 'Kolar Road, Near Sagar Institute, Bhopal',
      localityId: 'loc-kolar-road',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      pincode: '462042',
      latitude: 23.1812,
      longitude: 77.4598,
      genderType: 'BOTH',
      ownerContact: '9826012345',
      status: 'APPROVED',
      isFeatured: false,
      viewsCount: 67,
    },
  })

  await prisma.room.createMany({
    skipDuplicates: true,
    data: [
      { pgId: pg3.id, type: 'SINGLE', pricePerMonth: 5500, totalBeds: 4, availableBeds: 3, depositAmount: 11000 },
      { pgId: pg3.id, type: 'DOUBLE', pricePerMonth: 4000, totalBeds: 6, availableBeds: 4, depositAmount: 8000 },
      { pgId: pg3.id, type: 'TRIPLE', pricePerMonth: 3000, totalBeds: 9, availableBeds: 5, depositAmount: 6000 },
    ],
  })

  await prisma.amenity.upsert({
    where: { pgId: pg3.id },
    update: {},
    create: {
      pgId: pg3.id,
      wifi: true, foodIncluded: false, ac: true, parking: true,
      geyser: true, cctv: true, water24hr: true, gym: true,
    },
  })

  // PG 4 — Pending approval (to show in admin)
  await prisma.pg.upsert({
    where: { slug: 'blue-hills-pg-bhel' },
    update: {},
    create: {
      ownerId: owner2.id,
      name: 'Blue Hills PG',
      slug: 'blue-hills-pg-bhel',
      description: 'Newly built PG near BHEL area with all modern amenities.',
      address: 'BHEL Township, Sector 4, Bhopal',
      localityId: 'loc-bhel',
      city: 'Bhopal',
      pincode: '462022',
      genderType: 'BOYS',
      ownerContact: '9827054321',
      status: 'PENDING',
    },
  })

  console.log('✅ 4 PG listings created (3 approved, 1 pending)')

  // ─── 5. Seed Demo Tenants for Owner1 ──────────────────────
  console.log('👤 Creating demo tenants...')

  const tenant1 = await prisma.tenant.upsert({
    where: { id: 'tenant-rahul-001' },
    update: {},
    create: {
      id: 'tenant-rahul-001',
      pgId: pg1.id,
      ownerId: owner1.id,
      name: 'Rahul Sharma',
      phone: '9812345678',
      roomType: 'SINGLE',
      roomNumber: 'Room 1',
      rentAmount: 6500,
      depositPaid: 13000,
      dueDateDay: 1,
      moveInDate: new Date('2026-01-01'),
      status: 'ACTIVE',
    },
  })

  const tenant2 = await prisma.tenant.upsert({
    where: { id: 'tenant-priya-002' },
    update: {},
    create: {
      id: 'tenant-priya-002',
      pgId: pg1.id,
      ownerId: owner1.id,
      name: 'Priya Singh',
      phone: '9898765432',
      roomType: 'DOUBLE',
      roomNumber: 'Room 2',
      rentAmount: 4500,
      depositPaid: 9000,
      dueDateDay: 1,
      moveInDate: new Date('2026-02-01'),
      status: 'ACTIVE',
    },
  })

  const tenant3 = await prisma.tenant.upsert({
    where: { id: 'tenant-amit-003' },
    update: {},
    create: {
      id: 'tenant-amit-003',
      pgId: pg1.id,
      ownerId: owner1.id,
      name: 'Amit Kumar',
      phone: '9765432100',
      roomType: 'SINGLE',
      roomNumber: 'Room 3',
      rentAmount: 6500,
      depositPaid: 13000,
      dueDateDay: 1,
      moveInDate: new Date('2026-03-01'),
      status: 'ACTIVE',
    },
  })

  // Rent payments for May 2026
  await prisma.rentPayment.createMany({
    skipDuplicates: true,
    data: [
      {
        tenantId: tenant1.id, pgId: pg1.id, ownerId: owner1.id,
        month: 5, year: 2026, rentDue: 6500, amountPaid: 6500,
        balance: 0, status: 'PAID', paidDate: new Date('2026-05-02'),
        paymentMethod: 'UPI',
      },
      {
        tenantId: tenant2.id, pgId: pg1.id, ownerId: owner1.id,
        month: 5, year: 2026, rentDue: 4500, amountPaid: 0,
        balance: 4500, status: 'UNPAID',
      },
      {
        tenantId: tenant3.id, pgId: pg1.id, ownerId: owner1.id,
        month: 5, year: 2026, rentDue: 6500, amountPaid: 3000,
        balance: 3500, status: 'PARTIAL',
      },
    ],
  })

  console.log('✅ 3 tenants + rent payments seeded')

  // ─── 6. Seed Demo Notes ───────────────────────────────────
  console.log('📝 Creating demo notes...')

  await prisma.ownerNote.createMany({
    skipDuplicates: true,
    data: [
      {
        ownerId: owner1.id,
        pgId: pg1.id,
        title: 'AC Repair - Room 3',
        body: 'AC in Room 3 is not cooling properly. Called technician on 12 May. Follow up needed.',
        tags: ['maintenance', 'important'],
        isPinned: true,
      },
      {
        ownerId: owner1.id,
        pgId: pg1.id,
        title: 'May Electricity Bill',
        body: 'Electricity bill ₹3,200 paid on 10th May. Reading: 1240 units.',
        tags: ['expense'],
      },
    ],
  })

  console.log('✅ Demo notes created')

  // ─── 7. Add some inquiries ────────────────────────────────
  await prisma.inquiry.createMany({
    skipDuplicates: true,
    data: [
      {
        pgId: pg1.id,
        studentName: 'Ankit Gupta',
        studentPhone: '9876543210',
        message: 'Is single room available from June 1st?',
        contactedVia: 'FORM',
        status: 'NEW',
      },
      {
        pgId: pg2.id,
        studentName: 'Neha Patel',
        studentPhone: '9812312312',
        contactedVia: 'WHATSAPP',
        status: 'SEEN',
      },
    ],
  })

  console.log('\n✨ Seed complete!')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('Admin Login:')
  console.log('  Email:    admin@bhopalpg.in')
  console.log('  Password: Admin@BhopalPG2026')
  console.log('')
  console.log('Demo Owner Login:')
  console.log('  Email:    ramesh.pg@gmail.com')
  console.log('  Password: Owner@123')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
