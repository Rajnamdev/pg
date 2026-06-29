import { notFound } from 'next/navigation'
import Link from 'next/link'
import styles from './page.module.css'
import InquiryForm from './InquiryForm'
import ImageGallery from './ImageGallery'
import ContactBox from './ContactBox'
import ReviewSection from './ReviewSection'
import SaveButton from '@/components/ui/SaveButton'
import { API_BASE } from '@/lib/config'
import { findCollege } from '@/lib/colleges'
import { getDistanceKm, formatDistance } from '@/lib/distance'

// SVG Icons helper library for premium UI rendering (no emojis)
const Icons = {
  Location: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'text-bottom', marginRight: '4px' }}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  Room: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Bathroom: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8" />
      <path d="M4 12h16M12 2v4M12 22v-4M8 18h8" />
    </svg>
  ),
  Food: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v8c0 1.1.9 2 2 2h1a2 2 0 0 0 2-2z" />
    </svg>
  ),
  Cleaning: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
      <path d="M12 6v12M6 12h12" />
    </svg>
  ),
  Water: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-13-7-13S5 10.7 5 15a7 7 0 0 0 7 7z" />
    </svg>
  ),
  Security: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Wifi: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M1.42 9a16 16 0 0 1 21.16 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.94 0" />
      <line x1="12" y1="20" x2="12.01" y2="20" strokeWidth="3" />
    </svg>
  ),
  Laundry: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
      <circle cx="12" cy="13" r="4" />
      <line x1="6" y1="6" x2="18" y2="6" />
    </svg>
  ),
  Power: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  ),
  Curfew: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'text-bottom', marginRight: '4px' }}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  RuleCheck: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#27ae60" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  RuleCross: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  AC: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="2" x2="12" y2="22"></line>
      <line x1="2" y1="12" x2="22" y2="12"></line>
      <path d="M20 16.58L18 15l2-1.58M4 7.42L6 9 4 10.58M20 7.42L18 9l2 1.58M4 16.58L6 15L4 13.42"></path>
    </svg>
  ),
  Geyser: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22V12M8 18h8M12 8V2M7 5h10"></path>
    </svg>
  ),
  Parking: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <path d="M9 17V7h4a3 3 0 0 1 0 6H9"></path>
    </svg>
  ),
  Gym: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 6.5h11M6.5 17.5h11M3 10h18M3 14h18M3 10a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4z"></path>
    </svg>
  ),
  Study: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5v-15z"></path>
    </svg>
  )
}

async function getPg(slug) {
  try {
    const res = await fetch(`${API_BASE}/pgs/${slug}`, {
      cache: 'no-store',
    })
    if (res.status === 404) return null
    if (!res.ok) return null
    const data = await res.json()
    return data.data?.pg ?? null
  } catch { return null }
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const pg = await getPg(slug)
  if (!pg) return { title: 'PG Not Found' }
  return {
    title: `${pg.name} — PG in ${pg.locality?.name ?? pg.city}`,
    description: pg.description?.slice(0, 160) ?? `${pg.name} is a PG in ${pg.locality?.name}, ${pg.city}. Contact for availability.`,
  }
}

export default async function PgDetailPage({ params }) {
  const { slug } = await params
  const pg = await getPg(slug)
  if (!pg) notFound()

  const availableRooms = pg.rooms?.filter(r => r.isAvailable) ?? []
  const minPrice = availableRooms.length ? Math.min(...availableRooms.map(r => r.pricePerMonth)) : null

  let closestCollegeText = ''
  if (pg.locality?.nearbyColleges?.length > 0 && pg.latitude && pg.longitude) {
    let minDistance = Infinity
    let closestCollegeName = ''
    pg.locality.nearbyColleges.forEach(c => {
      const collegeData = findCollege(c)
      if (collegeData) {
        const dist = getDistanceKm(pg.latitude, pg.longitude, collegeData.lat, collegeData.lng)
        if (dist < minDistance) {
          minDistance = dist
          closestCollegeName = c
        }
      }
    })
    if (minDistance !== Infinity) {
      closestCollegeText = ` (${formatDistance(minDistance)} from ${closestCollegeName})`
    }
  }

  return (
    <div className={styles.page}>
      <div className="container">

        {/* ── Breadcrumb ─────────────────────────── */}
        <div className={styles.breadcrumb}>
          <Link href="/">Home</Link> / <Link href="/search">Find PG</Link> / <span>{pg.name}</span>
        </div>

        {/* ── Top Layout Row (Gallery + Info/Rooms Card) ── */}
        <div className={styles.topRow}>
          {/* Top Left: Carousel Image Gallery */}
          <div className={styles.topRowLeft}>
            <ImageGallery photos={pg.photos} pgName={pg.name} />
          </div>

          {/* Top Right: Header Info & Available Rooms Card */}
          <div className={styles.topRowRight}>
            <div className={styles.headerBlock}>
              <div className={styles.titleLine}>
                <h1 className={styles.pgTitleName}>{pg.name}</h1>
              </div>
              <div className={styles.metaLine}>
                <p className={styles.pgLocation}>
                  <Icons.Location /> {pg.address ?? pg.locality?.name}, {pg.city}{closestCollegeText}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                  <span className={`${styles.genderBadge} ${pg.genderType === 'BOYS' ? styles.boysBadge : pg.genderType === 'GIRLS' ? styles.girlsBadge : styles.coedBadge}`}>
                    {pg.genderType === 'BOYS' ? 'Boys PG' : pg.genderType === 'GIRLS' ? 'Girls PG' : 'Co-ed PG'}
                  </span>
                  <span className={styles.verifiedBadge}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}>
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Verified
                  </span>
                  <SaveButton pgId={pg.id} variant="text" style={{ marginLeft: 'auto' }} />
                </div>
              </div>
            </div>

            <div className={styles.priceRow}>
              {minPrice ? (
                <div className={styles.priceContainer}>
                  <span className={styles.priceAmount}>₹{minPrice.toLocaleString('en-IN')}</span>
                  <span className={styles.pricePer}>/month</span>
                </div>
              ) : (
                <div className={styles.priceContainer}>
                  <span className={styles.priceAmount}>Price on Request</span>
                </div>
              )}
            </div>

            {/* Available Room Options */}
            {pg.rooms?.length > 0 && (
              <div className={styles.roomTypesSection}>
                <h2 className={styles.smallSectionTitle}>Available Room Options</h2>
                <div className={styles.roomsListContainer}>
                  {pg.rooms.map(room => (
                    <div key={room.id} className={`${styles.roomListItem} ${!room.isAvailable ? styles.roomItemUnavailable : ''}`}>
                      <div className={styles.roomItemLeft}>
                        <span className={styles.roomItemTypeName}>{room.type?.replace(/_/g, ' ')} Room</span>
                        <div className={styles.roomMetaTags}>
                          {room.depositAmount && (
                            <span className={styles.roomMetaTag}>
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '4px' }}>
                                <rect x="2" y="4" width="20" height="16" rx="2" ry="2" />
                                <line x1="12" y1="18" x2="12" y2="18" strokeWidth="3" />
                              </svg>
                              Deposit: ₹{room.depositAmount.toLocaleString('en-IN')}
                            </span>
                          )}
                          {room.totalBeds && (
                            <span className={styles.roomMetaTag}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '4px' }}>
                                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                              </svg>
                              Beds: {room.availableBeds}/{room.totalBeds} Available
                            </span>
                          )}
                        </div>
                      </div>
                      <div className={styles.roomItemRight}>
                        <span className={styles.roomItemPriceText}>
                          ₹{room.pricePerMonth?.toLocaleString('en-IN')}<small>/month</small>
                        </span>
                        {room.isAvailable ? (
                          <span className={styles.availableBadge}>Available</span>
                        ) : (
                          <span className={styles.fullBadge}>Full</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* About Property */}
            <div className={styles.aboutPropertySection}>
              <h2 className={styles.smallSectionTitle}>About Property</h2>
              <p className={styles.descriptionText}>
                {pg.description || `${pg.name} offers premium fully furnished accommodation options designed for comfort and accessibility. Located conveniently in ${pg.locality?.name ?? pg.city}.`}
              </p>
            </div>
          </div>
        </div>

        {/* ── Bottom Layout Row (Highlights, Amenities, Rules + Sticky Contact Sidebar) ── */}
        <div className={styles.bottomRow}>
          {/* Main Details (Highlights, Amenities, Rules, Checklist, Colleges) */}
          <div className={styles.mainDetails}>
            {/* Highlights Grid */}
            <div className={styles.highlightsBoxCard}>
              <h2 className={styles.highlightsTitle}>Property Highlights</h2>
              <div className={styles.highlightsDetailsGrid}>
                <div className={styles.highlightBlock}>
                  <div className={styles.highlightIconWrapper}><Icons.Room /></div>
                  <div className={styles.highlightTexts}>
                    <span className={styles.highlightTitleText}>Room Type</span>
                    <span className={styles.highlightValueText}>
                      {pg.rooms?.map(r => r.type?.replace(/_/g, ' ')).filter((v, i, a) => a.indexOf(v) === i).join(', ') || 'Single / Sharing'}
                    </span>
                  </div>
                </div>
                <div className={styles.highlightBlock}>
                  <div className={styles.highlightIconWrapper}><Icons.Bathroom /></div>
                  <div className={styles.highlightTexts}>
                    <span className={styles.highlightTitleText}>Bathrooms</span>
                    <span className={styles.highlightValueText}>Attached / Common</span>
                  </div>
                </div>
                <div className={styles.highlightBlock}>
                  <div className={styles.highlightIconWrapper}><Icons.Food /></div>
                  <div className={styles.highlightTexts}>
                    <span className={styles.highlightTitleText}>Food</span>
                    <span className={styles.highlightValueText}>
                      {pg.amenities?.foodIncluded ? 'Breakfast, Lunch, Dinner' : 'Not Included'}
                    </span>
                  </div>
                </div>
                <div className={styles.highlightBlock}>
                  <div className={styles.highlightIconWrapper}><Icons.Cleaning /></div>
                  <div className={styles.highlightTexts}>
                    <span className={styles.highlightTitleText}>Cleaning</span>
                    <span className={styles.highlightValueText}>Daily Housekeeping</span>
                  </div>
                </div>
                <div className={styles.highlightBlock}>
                  <div className={styles.highlightIconWrapper}><Icons.Water /></div>
                  <div className={styles.highlightTexts}>
                    <span className={styles.highlightTitleText}>Water Supply</span>
                    <span className={styles.highlightValueText}>24x7 Hot & Cold</span>
                  </div>
                </div>
                <div className={styles.highlightBlock}>
                  <div className={styles.highlightIconWrapper}><Icons.Security /></div>
                  <div className={styles.highlightTexts}>
                    <span className={styles.highlightTitleText}>Security</span>
                    <span className={styles.highlightValueText}>
                      {pg.amenities?.cctv ? 'CCTV, Security Guard' : 'Gate Lock'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Relocated Quick Amenities Icon Bar */}
            <div className={styles.highlightsBoxCard} style={{ marginTop: '2rem' }}>
              <h2 className={styles.highlightsTitle}>Key Amenities</h2>
              <div className={styles.quickAmenitiesRow}>
                {[
                  { name: 'wifi', icon: <Icons.Wifi />, label: 'WiFi' },
                  { name: 'foodIncluded', icon: <Icons.Food />, label: 'Food' },
                  { name: 'laundry', icon: <Icons.Laundry />, label: 'Laundry' },
                  { name: 'cctv', icon: <Icons.Security />, label: 'Security' },
                  { name: 'powerBackup', icon: <Icons.Power />, label: 'Backup' }
                ].map((item, idx) => {
                  const available = pg.amenities?.[item.name]
                  return (
                    <div key={idx} className={`${styles.quickAmenityItem} ${available ? '' : styles.quickAmenityDisabled}`}>
                      <div className={styles.quickAmenityIconBox}>{item.icon}</div>
                      <span className={styles.quickAmenityLabel}>{item.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Relocated House Rules */}
            <div className={styles.houseRulesCard} style={{ marginTop: '2rem' }}>
              <h2 className={styles.highlightsTitle}>House Rules</h2>
              <div className={styles.houseRulesContentGrid}>
                <div className={`${styles.houseRuleItem} ${pg.rules?.visitorsAllowed ? styles.ruleAllowed : styles.ruleDisallowed}`}>
                  <span className={styles.ruleStatusIcon}>
                    {pg.rules?.visitorsAllowed ? <Icons.RuleCheck /> : <Icons.RuleCross />}
                  </span>
                  <div className={styles.ruleTexts}>
                    <span className={styles.ruleMainLabel}>Visitors</span>
                    <span className={styles.ruleValueSub}>{pg.rules?.visitorsAllowed ? 'Allowed' : 'Not Allowed'}</span>
                  </div>
                </div>
                <div className={`${styles.houseRuleItem} ${pg.rules?.smokingAllowed ? styles.ruleAllowed : styles.ruleDisallowed}`}>
                  <span className={styles.ruleStatusIcon}>
                    {pg.rules?.smokingAllowed ? <Icons.RuleCheck /> : <Icons.RuleCross />}
                  </span>
                  <div className={styles.ruleTexts}>
                    <span className={styles.ruleMainLabel}>Smoking</span>
                    <span className={styles.ruleValueSub}>{pg.rules?.smokingAllowed ? 'Allowed' : 'Not Allowed'}</span>
                  </div>
                </div>
                <div className={`${styles.houseRuleItem} ${pg.rules?.drinkingAllowed ? styles.ruleAllowed : styles.ruleDisallowed}`}>
                  <span className={styles.ruleStatusIcon}>
                    {pg.rules?.drinkingAllowed ? <Icons.RuleCheck /> : <Icons.RuleCross />}
                  </span>
                  <div className={styles.ruleTexts}>
                    <span className={styles.ruleMainLabel}>Drinking</span>
                    <span className={styles.ruleValueSub}>{pg.rules?.drinkingAllowed ? 'Allowed' : 'Not Allowed'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Amenities Detailed Checklist */}
            {pg.amenities && (
              <div className={styles.amenitiesChecklistSection} style={{ marginTop: '2rem' }}>
                <h2 className={styles.sectionHeaderTitle}>All Amenities Included</h2>
                <div className={styles.checklistGrid}>
                  {[
                    ['wifi', <Icons.Wifi />, 'High-Speed Wi-Fi'],
                    ['foodIncluded', <Icons.Food />, 'Mess Food Included'],
                    ['ac', <Icons.AC />, 'Air Conditioner'],
                    ['geyser', <Icons.Geyser />, 'Geyser / Water Heater'],
                    ['laundry', <Icons.Laundry />, 'Laundry Services'],
                    ['parking', <Icons.Parking />, 'Parking Area'],
                    ['cctv', <Icons.Security />, 'CCTV Security'],
                    ['gym', <Icons.Gym />, 'Fitness Gym'],
                    ['studyRoom', <Icons.Study />, 'Quiet Study Room'],
                    ['powerBackup', <Icons.Power />, 'Power Backup'],
                  ].map(([key, icon, label], idx) => pg.amenities[key] && (
                    <div key={idx} className={styles.checklistBlock}>
                      <span className={styles.checkIcon}>✔</span>
                      <span className={styles.checklistLabel} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        {icon} {label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Colleges and Curfew */}
            <div className={styles.additionalDetailsRow} style={{ marginTop: '2rem' }}>
               {pg.locality?.nearbyColleges?.length > 0 && (
                <div className={styles.detailsBoxCol}>
                  <h3 className={styles.detailsTitle}>Nearby Colleges</h3>
                  <div className={styles.collegesFlex}>
                    {pg.locality.nearbyColleges.map(c => {
                      const collegeData = findCollege(c)
                      let distanceText = ''
                      if (collegeData && pg.latitude && pg.longitude) {
                        const dist = getDistanceKm(pg.latitude, pg.longitude, collegeData.lat, collegeData.lng)
                        distanceText = ` (~${formatDistance(dist)})`
                      }
                      return (
                        <span key={c} className={styles.collegePillItem}>
                          {c}{distanceText}
                        </span>
                      )
                    })}
                  </div>
                </div>
              )}
              {pg.rules?.curfewTime && (
                <div className={styles.detailsBoxCol}>
                  <h3 className={styles.detailsTitle}>Curfew / Gate Closing</h3>
                  <div className={styles.curfewBox}>
                    <Icons.Curfew />
                    <span>Gate closes at <strong>{pg.rules.curfewTime}</strong></span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Right Column: Contact, Inquiry, and Stats */}
          <div className={styles.bottomRowRight}>
            <div className={styles.sidebarStickyBlock}>
              {/* Contact Box (Call/WhatsApp) */}
              <ContactBox pgId={pg.id} pgName={pg.name} />

              <div className={styles.sidebarDivider}><span>or send a message</span></div>

              {/* Inquiry Form */}
              <div className={styles.sidebarInquiryCard}>
                <h3 className={styles.sidebarCardTitle}>Send Enquiry</h3>
                <InquiryForm pgId={pg.id} pgName={pg.name} />
              </div>
            </div>
          </div>

          {/* Reviews Section Container */}
          <div className={styles.reviewsContainer}>
            <ReviewSection slug={slug} />
          </div>
        </div>

      </div>
    </div>
  )
}
