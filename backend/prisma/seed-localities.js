/**
 * seed-localities.js
 * Seeds all major Bhopal localities (areas) into the database.
 * Run: node prisma/seed-localities.js
 */
import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma  = new PrismaClient({ adapter })

const LOCALITIES = [
  // ── Major Student Hubs ──────────────────────────────────────────────────────
  { id: 'loc-mp-nagar',        name: 'MP Nagar',              colleges: ['MANIT', 'Barkatullah University', 'IIPS'] },
  { id: 'loc-arera-colony',    name: 'Arera Colony',          colleges: ['LNCT', 'Oriental College', 'Shri Ram Institute'] },
  { id: 'loc-kolar-road',      name: 'Kolar Road',            colleges: ['LNCT', 'Sagar Institute', 'ITM University'] },
  { id: 'loc-bhel',            name: 'BHEL',                  colleges: ['MANIT', 'UIT RGPV', 'RCET'] },
  { id: 'loc-habibganj',       name: 'Habibganj',             colleges: ['IIPS', 'Barkatullah University', 'MANIT'] },
  { id: 'loc-shah-jahanabad',  name: 'Shah Jahanabad',        colleges: ['Govt. Science College', 'MANIT', 'IIPS'] },

  // ── Popular Residential Areas ───────────────────────────────────────────────
  { id: 'loc-indrapuri',       name: 'Indrapuri',             colleges: ['MANIT', 'Barkatullah University'] },
  { id: 'loc-lalghati',        name: 'Lalghati',              colleges: ['MANIT', 'SIRT', 'Technocrats Institute'] },
  { id: 'loc-shahpura',        name: 'Shahpura',              colleges: ['LNCT', 'Technocrats Institute', 'ITM University'] },
  { id: 'loc-new-market',      name: 'New Market',            colleges: ['Govt. College', 'MANIT'] },
  { id: 'loc-10-number',       name: '10 Number Market',      colleges: ['MANIT', 'Barkatullah University'] },
  { id: 'loc-tulsi-nagar',     name: 'Tulsi Nagar',           colleges: ['Barkatullah University', 'IIPS'] },
  { id: 'loc-shivaji-nagar',   name: 'Shivaji Nagar',         colleges: ['Govt. Engineering College', 'MANIT'] },
  { id: 'loc-bhopal-talkies',  name: 'Bhopal Talkies',        colleges: ['Govt. Hamidia College', 'TIT College'] },
  { id: 'loc-piplani',         name: 'Piplani',               colleges: ['UIT RGPV', 'Medi-Caps University', 'SIRT'] },
  { id: 'loc-govindpura',      name: 'Govindpura',            colleges: ['UIT RGPV', 'Medi-Caps University'] },
  { id: 'loc-berasia-road',    name: 'Berasia Road',          colleges: ['SIRT', 'TIT College', 'VIT Bhopal'] },
  { id: 'loc-misrod',          name: 'Misrod',                colleges: ['LNCT', 'Sagar Institute', 'Oriental College'] },
  { id: 'loc-karond',          name: 'Karond',                colleges: ['Maulana Azad National Institute', 'LNCT'] },
  { id: 'loc-bairagarh',       name: 'Bairagarh',             colleges: ['RGPV', 'RCET', 'SIRT'] },
  { id: 'loc-danish-nagar',    name: 'Danish Nagar',          colleges: ['LNCT', 'VIT Bhopal'] },
  { id: 'loc-katara-hills',    name: 'Katara Hills',          colleges: ['MANIT', 'Barkatullah University', 'Medi-Caps'] },
  { id: 'loc-chuna-bhatti',    name: 'Chuna Bhatti',          colleges: ['MANIT', 'IIPS', 'Barkatullah University'] },
  { id: 'loc-bag-sewania',     name: 'Bag Sewania',           colleges: ['MANIT', 'Barkatullah University'] },
  { id: 'loc-airport-road',    name: 'Airport Road',          colleges: ['Medi-Caps University', 'VIT Bhopal'] },
  { id: 'loc-hoshangabad-rd',  name: 'Hoshangabad Road',      colleges: ['ITM University', 'SIRT', 'VIT Bhopal'] },
  { id: 'loc-bawadiya-kalan',  name: 'Bawadiya Kalan',        colleges: ['LNCT', 'Oriental College'] },
  { id: 'loc-trilanga',        name: 'Trilanga',              colleges: ['LNCT', 'Sagar Institute'] },
  { id: 'loc-ayodhya-bypass',  name: 'Ayodhya Bypass',        colleges: ['SIRT', 'TIT', 'Technocrats'] },
  { id: 'loc-mandideep',       name: 'Mandideep',             colleges: ['ITM University', 'LNCT'] },
  { id: 'loc-raisen-road',     name: 'Raisen Road',           colleges: ['SIRT', 'MANIT', 'BU'] },
  { id: 'loc-kotra-sultanabad', name: 'Kotra Sultanabad',     colleges: ['Govt. Medical College', 'Gandhi Medical'] },
  { id: 'loc-jumerati',        name: 'Jumerati',              colleges: ['IIPS', 'Barkatullah University'] },
  { id: 'loc-kamla-park',      name: 'Kamla Park',            colleges: ['Govt. College', 'IIPS'] },
  { id: 'loc-rohit-nagar',     name: 'Rohit Nagar',           colleges: ['LNCT', 'Sagar Institute', 'VIT Bhopal'] },
]

// ── Nearby locality map: which areas are close to each other ──────────────────
// This is stored in the DB as a JSON field or kept in-code for the search logic.
// We export it so the backend can use it for nearby-area fallback searches.
export const NEARBY_MAP = {
  'loc-mp-nagar':       ['loc-habibganj', 'loc-indrapuri', 'loc-chuna-bhatti', 'loc-10-number', 'loc-tulsi-nagar'],
  'loc-habibganj':      ['loc-mp-nagar', 'loc-indrapuri', 'loc-chuna-bhatti', 'loc-katara-hills'],
  'loc-arera-colony':   ['loc-shahpura', 'loc-misrod', 'loc-kolar-road', 'loc-danish-nagar', 'loc-bawadiya-kalan'],
  'loc-kolar-road':     ['loc-arera-colony', 'loc-misrod', 'loc-shahpura', 'loc-trilanga', 'loc-danish-nagar'],
  'loc-bhel':           ['loc-govindpura', 'loc-piplani', 'loc-bairagarh', 'loc-karond'],
  'loc-shah-jahanabad': ['loc-new-market', 'loc-bhopal-talkies', 'loc-jumerati', 'loc-kamla-park'],
  'loc-indrapuri':      ['loc-mp-nagar', 'loc-habibganj', 'loc-lalghati', 'loc-bag-sewania'],
  'loc-lalghati':       ['loc-indrapuri', 'loc-berasia-road', 'loc-ayodhya-bypass', 'loc-katara-hills'],
  'loc-shahpura':       ['loc-arera-colony', 'loc-kolar-road', 'loc-misrod', 'loc-danish-nagar'],
  'loc-new-market':     ['loc-shah-jahanabad', 'loc-bhopal-talkies', 'loc-shivaji-nagar', 'loc-kamla-park'],
  'loc-10-number':      ['loc-mp-nagar', 'loc-tulsi-nagar', 'loc-chuna-bhatti'],
  'loc-tulsi-nagar':    ['loc-10-number', 'loc-mp-nagar', 'loc-shivaji-nagar'],
  'loc-shivaji-nagar':  ['loc-tulsi-nagar', 'loc-new-market', 'loc-bhopal-talkies'],
  'loc-bhopal-talkies': ['loc-shah-jahanabad', 'loc-new-market', 'loc-shivaji-nagar', 'loc-jumerati'],
  'loc-piplani':        ['loc-bhel', 'loc-govindpura', 'loc-bairagarh', 'loc-karond'],
  'loc-govindpura':     ['loc-piplani', 'loc-bhel', 'loc-bairagarh'],
  'loc-berasia-road':   ['loc-lalghati', 'loc-ayodhya-bypass', 'loc-karond'],
  'loc-misrod':         ['loc-arera-colony', 'loc-kolar-road', 'loc-shahpura', 'loc-trilanga'],
  'loc-karond':         ['loc-bhel', 'loc-piplani', 'loc-govindpura', 'loc-berasia-road'],
  'loc-bairagarh':      ['loc-bhel', 'loc-govindpura', 'loc-piplani'],
  'loc-danish-nagar':   ['loc-arera-colony', 'loc-shahpura', 'loc-kolar-road', 'loc-bawadiya-kalan'],
  'loc-katara-hills':   ['loc-habibganj', 'loc-lalghati', 'loc-indrapuri', 'loc-bag-sewania'],
  'loc-chuna-bhatti':   ['loc-mp-nagar', 'loc-habibganj', 'loc-10-number', 'loc-bag-sewania'],
  'loc-bag-sewania':    ['loc-indrapuri', 'loc-katara-hills', 'loc-chuna-bhatti', 'loc-lalghati'],
  'loc-airport-road':   ['loc-hoshangabad-rd', 'loc-govindpura', 'loc-piplani'],
  'loc-hoshangabad-rd': ['loc-airport-road', 'loc-govindpura', 'loc-piplani'],
  'loc-bawadiya-kalan': ['loc-arera-colony', 'loc-danish-nagar', 'loc-kolar-road'],
  'loc-trilanga':       ['loc-kolar-road', 'loc-misrod', 'loc-arera-colony'],
  'loc-ayodhya-bypass': ['loc-lalghati', 'loc-berasia-road', 'loc-karond'],
  'loc-mandideep':      ['loc-hoshangabad-rd', 'loc-airport-road'],
  'loc-raisen-road':    ['loc-katara-hills', 'loc-habibganj', 'loc-mp-nagar'],
  'loc-kotra-sultanabad':['loc-shah-jahanabad', 'loc-new-market', 'loc-jumerati'],
  'loc-jumerati':       ['loc-shah-jahanabad', 'loc-bhopal-talkies', 'loc-kotra-sultanabad', 'loc-kamla-park'],
  'loc-kamla-park':     ['loc-shah-jahanabad', 'loc-jumerati', 'loc-new-market'],
  'loc-rohit-nagar':    ['loc-kolar-road', 'loc-arera-colony', 'loc-misrod'],
}

async function main() {
  console.log('🌍 Seeding all Bhopal localities...\n')

  let created = 0, skipped = 0

  for (const loc of LOCALITIES) {
    try {
      await prisma.locality.upsert({
        where: { id: loc.id },
        update: {
          name:           loc.name,
          nearbyColleges: loc.colleges,
          isActive:       true,
        },
        create: {
          id:             loc.id,
          name:           loc.name,
          city:           'Bhopal',
          nearbyColleges: loc.colleges,
          isActive:       true,
        },
      })
      console.log(`  ✅ ${loc.name}`)
      created++
    } catch (e) {
      console.log(`  ⚠️  ${loc.name} — skipped (${e.message})`)
      skipped++
    }
  }

  console.log(`\n✨ Done! ${created} localities upserted, ${skipped} skipped.`)
  console.log(`📍 Total Bhopal areas: ${LOCALITIES.length}`)
}

main()
  .catch(e => { console.error('❌ Failed:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
