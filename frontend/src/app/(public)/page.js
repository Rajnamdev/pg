import Link from 'next/link'
import Image from 'next/image'
import styles from './page.module.css'
import SaveButton from '@/components/ui/SaveButton'

import { API_BASE } from '@/lib/config'

async function getAllPgs() {
  try {
    const res = await fetch(`${API_BASE}/pgs?limit=48`, {
      cache: 'no-store',
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.data?.pgs ?? []
  } catch {
    return []
  }
}

async function getPopularLocalities() {
  try {
    const res = await fetch(`${API_BASE}/pgs/meta/popular-localities?limit=8`, {
      cache: 'no-store',
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.data?.localities ?? []
  } catch {
    return []
  }
}

export default async function HomePage() {
  const [pgs, popularLocalities] = await Promise.all([getAllPgs(), getPopularLocalities()])

  return (
    <main className={styles.page}>

      {/* ── HERO ─────────────────────────────────────────── */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>

          {/* Left Content */}
          <div className={styles.heroLeft}>

            {/* Top badge */}
            <div className={styles.heroBadge} id="hero-badge">
              <span className={styles.badgeFull}>#1 Platform for Student Accommodation</span>
              <span className={styles.badgeShort}>#1 Student PG Platform</span>
            </div>

            <h1 className={styles.heroH1}>
              Find Your <span className={styles.heroAccent}>Perfect Stay</span><br />
              Near Your College
            </h1>

            {/* Subtitle */}
            <p className={styles.heroP}>
              Rooms, PGs and Homes for Students.
            </p>

            {/* Search Bar */}
            <form className={styles.searchForm} action="/search" method="GET" id="hero-search">
              <div className={styles.searchBar}>
                {/* Location input */}
                <div className={styles.searchInputWrap}>
                  <svg className={styles.searchIcon} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                  <input
                    type="text"
                    name="q"
                    placeholder="Search location, area or college"
                    className={styles.searchInput}
                    id="s-search"
                    autoComplete="off"
                  />
                </div>


                {/* Search button */}
                <button type="submit" className={styles.searchBtn} id="search-btn">
                  <span className={styles.searchBtnText}>Search</span>
                  <span className={styles.searchBtnIcon}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="4" y1="21" x2="4" y2="14" />
                      <line x1="4" y1="10" x2="4" y2="3" />
                      <line x1="12" y1="21" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12" y2="3" />
                      <line x1="20" y1="21" x2="20" y2="16" />
                      <line x1="20" y1="12" x2="20" y2="3" />
                      <line x1="1" y1="14" x2="7" y2="14" />
                      <line x1="9" y1="8" x2="15" y2="8" />
                      <line x1="17" y1="16" x2="23" y2="16" />
                    </svg>
                  </span>
                </button>
              </div>
            </form>

            {/* Trust Badges */}
            <div className={styles.trustBadges}>
              <div className={styles.trustBadge}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6C4DFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                <span>Verified Properties</span>
              </div>
              <div className={styles.trustBadge}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6C4DFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
                </svg>
                <span>No Brokerage</span>
              </div>
              <div className={styles.trustBadge}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6C4DFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                <span>Best Price Guarantee</span>
              </div>
              <div className={styles.trustBadge}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6C4DFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.21h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.82a16 16 0 0 0 6.29 6.29l.93-.93a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
                <span>24x7 Support</span>
              </div>
            </div>
          </div>

          {/* Right Illustration — UNCHANGED */}
          <div className={styles.heroRight}>
            <div className={styles.heroCityBg}>
              {/* Buildings SVG */}
              <svg className={styles.buildingsSvg} viewBox="0 0 420 280" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Left-most background building */}
                <rect x="0" y="120" width="35" height="140" rx="3" fill="#e5e2fa" fillOpacity="0.92"/>
                
                {/* Back buildings */}
                <rect x="25" y="100" width="55" height="160" rx="4" fill="#dbd8f8" fillOpacity="0.95"/>
                <rect x="37" y="85" width="31" height="20" rx="2" fill="#cdc9f6" fillOpacity="0.95"/>
                {/* Windows back-left */}
                <rect x="32" y="110" width="12" height="10" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="52" y="110" width="12" height="10" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="32" y="128" width="12" height="10" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="52" y="128" width="12" height="10" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>

                {/* Center-left building */}
                <rect x="90" y="70" width="70" height="190" rx="4" fill="#ded9fb" fillOpacity="0.98"/>
                <rect x="105" y="55" width="40" height="18" rx="2" fill="#d1c9fb" fillOpacity="0.95"/>
                {/* Windows */}
                <rect x="98" y="82" width="14" height="12" rx="1" fill="#b8b1f7" fillOpacity="0.95"/>
                <rect x="120" y="82" width="14" height="12" rx="1" fill="#b8b1f7" fillOpacity="0.95"/>
                <rect x="142" y="82" width="11" height="12" rx="1" fill="#b8b1f7" fillOpacity="0.95"/>
                <rect x="98" y="104" width="14" height="12" rx="1" fill="#b8b1f7" fillOpacity="0.95"/>
                <rect x="120" y="104" width="14" height="12" rx="1" fill="#b8b1f7" fillOpacity="0.95"/>

                {/* Mid-center building */}
                <rect x="175" y="90" width="60" height="170" rx="4" fill="#e4e0fb" fillOpacity="0.98"/>
                <rect x="187" y="105" width="12" height="10" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="207" y="105" width="12" height="10" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="187" y="123" width="12" height="10" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="207" y="123" width="12" height="10" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>

                {/* Right building tall */}
                <rect x="250" y="50" width="65" height="210" rx="4" fill="#dbd8f8" fillOpacity="0.95"/>
                <rect x="263" y="35" width="39" height="18" rx="2" fill="#cdc9f6" fillOpacity="0.95"/>
                <rect x="258" y="62" width="14" height="12" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="280" y="62" width="14" height="12" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="258" y="83" width="14" height="12" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>
                <rect x="280" y="83" width="14" height="12" rx="1" fill="#bbb5f3" fillOpacity="0.95"/>

                {/* Far right building */}
                <rect x="325" y="110" width="35" height="150" rx="3" fill="#d0cbf7" fillOpacity="0.95"/>

                {/* Far right tall building */}
                <rect x="365" y="90" width="55" height="170" rx="4" fill="#ded9fb" fillOpacity="0.98"/>
                <rect x="373" y="100" width="12" height="10" rx="1" fill="#b8b1f7" fillOpacity="0.95"/>
                <rect x="393" y="100" width="12" height="10" rx="1" fill="#b8b1f7" fillOpacity="0.95"/>

                {/* Ground */}
                <rect x="0" y="258" width="420" height="22" rx="0" fill="#d4cff8" fillOpacity="0.8"/>
              </svg>

              {/* Location pin */}
              <div className={styles.locationPin}>
                <svg width="40" height="52" viewBox="0 0 52 66" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <ellipse cx="26" cy="63" rx="12" ry="3" fill="rgba(108,77,255,0.18)"/>
                  <path d="M26 0C14.954 0 6 8.954 6 20c0 15 20 43 20 43S46 35 46 20C46 8.954 37.046 0 26 0z" fill="#5b4cdb"/>
                  <path d="M26 2C15.507 2 7 10.507 7 21c0 14.5 19 41.5 19 41.5S45 35.5 45 21C45 10.507 36.493 2 26 2z" fill="#6C4DFF"/>
                  <circle cx="26" cy="21" r="9" fill="white"/>
                  <circle cx="26" cy="21" r="5" fill="#6C4DFF"/>
                </svg>
              </div>

              {/* The student illustration */}
              <Image
                src="/hero-character-v4.png"
                alt="Student finding PG"
                width={340}
                height={380}
                className={styles.heroIllustration}
                priority
              />
            </div>
          </div>
        </div>

        {/* Category Cards — inside hero, below the two columns */}
        <div className={styles.heroCatsWrap}>
          <div className={styles.categoryCards}>
            <Link href="/search?gender=BOYS" className={styles.catCard} id="cat-boys">
              <span className={styles.catIcon} style={{ background: '#e0f2fe' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </span>
              <div className={styles.catInfo}>
                <span className={styles.catLabel}>PG for Boys</span>
                <span className={styles.catCount}>120+ Properties</span>
              </div>
            </Link>
            <Link href="/search?gender=GIRLS" className={styles.catCard} id="cat-girls">
              <span className={styles.catIcon} style={{ background: '#fce7f3' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#db2777" strokeWidth="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </span>
              <div className={styles.catInfo}>
                <span className={styles.catLabel}>PG for Girls</span>
                <span className={styles.catCount}>150+ Properties</span>
              </div>
            </Link>
            <div className={`${styles.catCard} ${styles.catCardDisabled}`} id="cat-rooms">
              <span className={styles.catIcon} style={{ background: '#ffedd5' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ea580c" strokeWidth="2.5"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-4 0v2"/></svg>
              </span>
              <div className={styles.catInfo}>
                <span className={styles.catLabel}>Rooms</span>
                <span className={`${styles.comingSoonBadge} ${styles.badgeOrange}`}>Coming Soon</span>
              </div>
            </div>
            <div className={`${styles.catCard} ${styles.catCardDisabled}`} id="cat-flats">
              <span className={styles.catIcon} style={{ background: '#dcfce7' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#15803d" strokeWidth="2.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              </span>
              <div className={styles.catInfo}>
                <span className={styles.catLabel}>Flats</span>
                <span className={`${styles.comingSoonBadge} ${styles.badgeGreen}`}>Coming Soon</span>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* ── POPULAR LOCALITIES ────────────────────────────── */}
      {popularLocalities.length > 0 && (
        <section className={styles.localitiesSection}>
          <div className={styles.localitiesHeader}>
            <h2 className={styles.localitiesTitle}>Popular Localities in Bhopal</h2>
            <Link href="/search" className={styles.seeAllLink} id="localities-see-all">
              See all
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </Link>
          </div>
          <div className={styles.localitiesScroll}>
            {popularLocalities.map((loc) => (
              <Link
                key={loc.id}
                href={`/search?locality=${loc.id}`}
                className={styles.localityCard}
                id={`locality-${loc.id}`}
              >
                <div className={styles.localityImgWrap}>
                  {loc.coverUrl ? (
                    <img
                      src={loc.coverUrl}
                      alt={loc.name}
                      className={styles.localityImg}
                      loading="lazy"
                    />
                  ) : (
                    <div className={styles.localityImgFb}>
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="1.5">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                        <polyline points="9 22 9 12 15 12 15 22"/>
                      </svg>
                    </div>
                  )}
                  <div className={styles.localityOverlay} />
                </div>
                <div className={styles.localityInfo}>
                  <span className={styles.localityName}>{loc.name}</span>
                  <span className={styles.localityCount}>{loc.pgCount}+ Stays</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}



      {/* ── ROOMS SECTION ─────────────────────────────────── */}
      <section className={styles.roomsSection}>
        <div className="container">
          <div className={styles.roomsHeader}>
            <div>
              <h2 className={styles.roomsTitle}>Available PGs in Bhopal</h2>
              <p className={styles.roomsSub}>All listings are physically verified by our team</p>
            </div>
            <Link href="/search" className={styles.seeAll}>See all rooms →</Link>
          </div>

          {pgs.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIco}></div>
              <h3>Listings Coming Soon</h3>
              <p>We are adding verified PGs to our platform. Check back shortly or contact us.</p>
              <div className={styles.emptyBtns}>
                <a href="tel:8976487428" className="btn btn-primary btn-sm">Call Us</a>
                <a href="https://wa.me/918976487428" target="_blank" rel="noopener noreferrer"
                  className={`btn btn-sm ${styles.waBtn}`}>WhatsApp</a>
              </div>
            </div>
          ) : (
            <div className={styles.roomsGrid}>
              {pgs.map(pg => <PgCard key={pg.id} pg={pg} />)}
            </div>
          )}
        </div>
      </section>

      {/* ── FEATURES BENEFITS SECTION ──────────────────── */}
      <section className={styles.featuresSection}>
        <div className="container">
          <div className={styles.featuresBox}>
            <div className={styles.featureItem}>
              <div className={styles.featureIconWrap}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6C4DFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </div>
              <div className={styles.featureText}>
                <p className={styles.featureTitle}>Easy Search</p>
                <p className={styles.featureDesc}>Find stays near your college in just a few clicks.</p>
              </div>
            </div>

            <div className={styles.featureItem}>
              <div className={styles.featureIconWrap}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6C4DFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <polyline points="9 11 11 13 15 9"/>
                </svg>
              </div>
              <div className={styles.featureText}>
                <p className={styles.featureTitle}>Verified Listings</p>
                <p className={styles.featureDesc}>All properties are verified for your safety.</p>
              </div>
            </div>

            <div className={styles.featureItem}>
              <div className={styles.featureIconWrap}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6C4DFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="5" x2="5" y2="19"/>
                  <circle cx="6.5" cy="6.5" r="2.5"/>
                  <circle cx="17.5" cy="17.5" r="2.5"/>
                </svg>
              </div>
              <div className={styles.featureText}>
                <p className={styles.featureTitle}>Affordable Options</p>
                <p className={styles.featureDesc}>Choose the best stay within your budget.</p>
              </div>
            </div>

            <div className={styles.featureItem}>
              <div className={styles.featureIconWrap}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6C4DFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="13" r="8"/>
                  <path d="M12 5v4"/>
                  <path d="M9 2h6"/>
                  <path d="M12 13l3-3"/>
                </svg>
              </div>
              <div className={styles.featureText}>
                <p className={styles.featureTitle}>Hassle Free</p>
                <p className={styles.featureDesc}>Connect directly with property owners.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CONTACT STRIP ─────────────────────────────────── */}
      <section className={styles.ctaStrip}>
        <div className="container">
          <div className={styles.ctaInner}>
            <div className={styles.ctaText}>
              <h3>Need help finding a PG?</h3>
              <p>Tell us your budget &amp; college — we&apos;ll send the best options on WhatsApp.</p>
            </div>
            <div className={styles.ctaBtns}>
              <a href="tel:8976487428" className={`btn ${styles.ctaCall}`}>Call Free Helpline</a>
              <a href="https://wa.me/918976487428?text=Hi!+I+need+help+finding+a+PG+in+Bhopal."
                target="_blank" rel="noopener noreferrer"
                className={`btn ${styles.ctaWa}`}>WhatsApp Now</a>
            </div>
          </div>
        </div>
      </section>

    </main>
  )
}


// ── PG Card ──────────────────────────────────────────────────────────────────
function PgCard({ pg }) {
  const available = pg.rooms?.filter(r => r.isAvailable) ?? []
  const minPrice  = available.length
    ? available.reduce((min, r) => r.pricePerMonth < min ? r.pricePerMonth : min, available[0].pricePerMonth)
    : null
  const cover = pg.photos?.find(p => p.isCover)?.url

  return (
    <div className={styles.pgCard} style={{ position: 'relative' }}>
      <Link href={`/pgs/${pg.slug}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
        <div className={styles.pgThumb}>
          {cover
            ? <img src={cover} alt={pg.name} loading="lazy" />
            : <div className={styles.pgThumbFb}></div>
          }
          <span className={`${styles.gBadge} ${
            pg.genderType === 'BOYS'  ? styles.gBoy :
            pg.genderType === 'GIRLS' ? styles.gGirl : styles.gCoed
          }`}>
            {pg.genderType === 'BOYS' ? 'Boys' : pg.genderType === 'GIRLS' ? 'Girls' : 'Co-ed'}
          </span>
        </div>
        <div className={styles.pgInfo}>
          <h3 className={styles.pgName}>{pg.name}</h3>
          <p className={styles.pgLoc}>
            <span className={styles.pgLocIcon}>📍</span>
            {pg.locality?.name ?? 'Bhopal'}
          </p>
          <div className={styles.pgAmen}>
            {pg.amenities?.wifi         && <span className={styles.amenTag}>Wi-Fi</span>}
            {pg.amenities?.foodIncluded && <span className={styles.amenTag}>Food</span>}
            {pg.amenities?.ac           && <span className={styles.amenTag}>AC</span>}
            {pg.amenities?.cctv         && <span className={styles.amenTag}>CCTV</span>}
          </div>
          <div className={styles.pgPriceRow}>
            <div>
              {minPrice
                ? <>
                    <span className={styles.pgPrice}>₹{minPrice.toLocaleString('en-IN')}</span>
                    <span className={styles.pgPricePer}> / month</span>
                  </>
                : <span className={styles.pgPriceNA}>Price on request</span>
              }
            </div>
            <span className={styles.pgCta}>View →</span>
          </div>
        </div>
      </Link>
      <SaveButton pgId={pg.id} style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 10, width: '32px', height: '32px' }} />
    </div>
  )
}
