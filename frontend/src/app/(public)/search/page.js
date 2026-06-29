'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import styles from './page.module.css'
import SaveButton from '@/components/ui/SaveButton'
import { useCompare } from '@/context/CompareContext'
import { pgApi } from '@/lib/api'
import { BHOPAL_COLLEGES, findCollege } from '@/lib/colleges'
import { getDistanceKm, formatDistance } from '@/lib/distance'

export default function SearchPage() {
  return (
    <Suspense fallback={<div style={{ padding: '4rem 2rem', textPrompt: 'center', textAlign: 'center', color: 'var(--color-muted)', fontWeight: '600' }}>Loading BhopalPG Search...</div>}>
      <SearchPageContent />
    </Suspense>
  )
}

function SearchPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Read initial states from URL parameters
  const initialLocality = searchParams.get('locality') || ''
  const initialGender = searchParams.get('gender') || ''
  const initialMaxPrice = searchParams.get('maxPrice') || '20000'
  const initialPage = Number(searchParams.get('page')) || 1
  const initialQ = searchParams.get('q') || ''

  // Filter States
  const [locality, setLocality] = useState(initialLocality)
  const [gender, setGender] = useState(initialGender)
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice)
  const [page, setPage] = useState(initialPage)
  const [q, setQ] = useState(initialQ)
  const [college, setCollege] = useState('')

  // Temporary Price slider state for smooth active dragging updates
  const [tempMaxPrice, setTempMaxPrice] = useState(initialMaxPrice)

  // Localities list loaded on mount + filtered by college
  const [allLocalities, setAllLocalities] = useState([])
  const localities = college
    ? allLocalities.filter(l => l.nearbyColleges?.includes(college))
    : allLocalities

  // Query Results States
  const [pgs, setPgs] = useState([])
  const [nearbyPgs, setNearbyPgs] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  // Load localities list on mount
  useEffect(() => {
    pgApi.localities()
      .then(res => setAllLocalities(res?.localities || []))
      .catch(err => console.error('Error fetching localities:', err))
  }, [])

  // Sync state if URL changes directly (e.g. Back/Forward navigation)
  useEffect(() => {
    setLocality(searchParams.get('locality') || '')
    setGender(searchParams.get('gender') || '')
    const p = searchParams.get('maxPrice') || '20000'
    setMaxPrice(p)
    setTempMaxPrice(p)
    setPage(Number(searchParams.get('page')) || 1)
    setQ(searchParams.get('q') || '')
  }, [searchParams])

  // Fetch results when query states change
  useEffect(() => {
    let active = true
    setLoading(true)

    const params = {}
    if (locality) params.locality = locality
    if (gender) params.gender = gender
    if (maxPrice && maxPrice !== '20000') params.maxPrice = maxPrice
    if (page > 1) params.page = page
    if (q) params.q = q

    // Update URL query parameters dynamically without full browser reload
    const queryString = new URLSearchParams(params).toString()
    router.replace(`/search${queryString ? '?' + queryString : ''}`, { scroll: false })

    pgApi.list(params)
      .then(data => {
        if (!active) return
        setPgs(data.pgs || [])
        setNearbyPgs(data.nearbyPgs || [])
        setTotal(data.total || 0)
        setTotalPages(data.pages || 1)
        setLoading(false)
      })
      .catch(err => {
        if (!active) return
        console.error('Error fetching PGs:', err)
        setPgs([])
        setNearbyPgs([])
        setTotal(0)
        setTotalPages(1)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [locality, gender, maxPrice, page, q]) // router intentionally omitted — stable ref, including it causes extra runs

  // Reset page index on filter edits
  const handleLocalityChange = (e) => {
    setLocality(e.target.value)
    setPage(1)
  }

  const handleGenderChange = (val) => {
    setGender(val)
    setPage(1)
  }

  const handlePriceRelease = () => {
    if (tempMaxPrice !== maxPrice) {
      setMaxPrice(tempMaxPrice)
      setPage(1)
    }
  }

  const handleClearFilters = () => {
    setLocality('')
    setGender('')
    setMaxPrice('20000')
    setTempMaxPrice('20000')
    setPage(1)
    setQ('')
    setCollege('')
  }

  // Find selected locality name for UI description
  const selectedLocality = locality
    ? localities.find(l => l.id === locality)
    : null

  return (
    <div className={styles.page}>
      
      {/* ── CSS Checkbox Hack for Mobile Filter Panel ───────── */}
      <input type="checkbox" id="mobile-filter-toggle" className={styles.mobileFilterToggle} />

      {/* ── Sidebar Filter ──────────────────────────── */}
      <aside className={styles.sidebar}>
        <div className={styles.filterHeader}>
          <div className={styles.filterTitle}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>Filters</span>
          </div>
          {/* Close trigger for mobile */}
          <label htmlFor="mobile-filter-toggle" className={styles.mobileClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </label>
        </div>

        <form className={styles.filterForm} onSubmit={(e) => e.preventDefault()}>
          
          {/* Section 1: Locality Selection */}
          <div className={styles.filterSection}>
            <div className={styles.sectionHeading}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
              </svg>
              <span>Locality</span>
            </div>

            {/* College shortcut filter */}
            <div className={styles.fg} style={{ marginBottom: '8px' }}>
              <label className={styles.label}>Near College</label>
              <select
                className={styles.inp}
                value={college}
                onChange={e => { setCollege(e.target.value); setLocality(''); setPage(1) }}
              >
                <option value="">Any College</option>
                {BHOPAL_COLLEGES.map(c => (
                  <option key={c.name} value={c.name}>{c.name} — {c.fullName}</option>
                ))}
              </select>
            </div>

            <div className={styles.fg}>
              <label className={styles.label}>Select Area</label>
              <select name="locality" className={styles.inp} value={locality} onChange={handleLocalityChange}>
                <option value="">{college ? `All near ${college}` : 'All Areas of Bhopal'}</option>
                {localities.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 2: Gender Preferences */}
          <div className={styles.filterSection}>
            <div className={styles.sectionHeading}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
              </svg>
              <span>Gender Preference</span>
            </div>

            <div className={styles.fg}>
              <label className={styles.label}>Show Only</label>
              <div className={styles.pills}>
                {[['', 'All'], ['BOYS', 'Boys'], ['GIRLS', 'Girls'], ['BOTH', 'Co-ed']].map(([val, lbl]) => (
                  <label key={val} className={`${styles.pillOpt} ${gender === val ? styles.pillOptOn : ''}`}>
                    <input 
                      type="radio" 
                      name="gender" 
                      value={val}
                      checked={gender === val}
                      onChange={() => handleGenderChange(val)}
                    />
                    {lbl}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3: Interactive Budget Range Slider */}
          <div className={styles.filterSection}>
            <div className={styles.sectionHeading}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              <span>Monthly Budget</span>
            </div>
            
            <div className={styles.rangeWrapper}>
              <div className={styles.rangeLabelWrapper}>
                <span>Max Rent</span>
                <span className={styles.budgetValueBadge} id="budget-badge">
                  {tempMaxPrice && tempMaxPrice !== '20000'
                    ? `₹${Number(tempMaxPrice).toLocaleString('en-IN')}`
                    : 'Any Budget'
                  }
                </span>
              </div>
              <input 
                type="range" 
                name="maxPrice" 
                min="2000" 
                max="20000" 
                step="500" 
                value={tempMaxPrice}
                onChange={(e) => setTempMaxPrice(e.target.value)}
                onMouseUp={handlePriceRelease}
                onTouchEnd={handlePriceRelease}
                onKeyUp={handlePriceRelease}
                className={styles.rangeSlider}
                id="budget-slider"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--color-muted)', fontWeight: '600', padding: '0 2px' }}>
                <span>₹2,000</span>
                <span>₹11,000</span>
                <span>Any Budget</span>
              </div>
            </div>
          </div>

          <button type="button" className={styles.clearBtn} onClick={handleClearFilters}>
            Clear all filters
          </button>
        </form>
      </aside>

      {/* ── Results ─────────────────────────────────── */}
      <main className={styles.results}>
        <div className={styles.resultsHead}>
          <div className={styles.resultCount}>
            {selectedLocality
              ? total > 0
                ? <>Found <span>{total}</span> room{total === 1 ? '' : 's'} in <strong>{selectedLocality.name}</strong>{q ? <> for &ldquo;<strong>{q}</strong>&rdquo;</> : null}</>
                : <>No rooms found in <strong>{selectedLocality.name}</strong>{q ? <> for &ldquo;<strong>{q}</strong>&rdquo;</> : null}</>
              : total > 0
                ? <>Found <span>{total}</span> room{total === 1 ? '' : 's'} in <strong>Bhopal</strong>{q ? <> for &ldquo;<strong>{q}</strong>&rdquo;</> : null}</>
                : <>No rooms found{q ? <> for &ldquo;<strong>{q}</strong>&rdquo;</> : null}</>
            }
          </div>
          <Link href="/" className={styles.backLink}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back Home</span>
          </Link>
        </div>

        {/* Dynamic results layout with loading transition */}
        <div className={loading ? styles.gridLoading : ''}>
          {pgs.length === 0 && !nearbyPgs.length && !loading ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <p className={styles.emptyTitle}>No matching listings</p>
              <p className={styles.emptyText}>We couldn't find any PGs matching your filters. Try modifying your filters or expanding your budget.</p>
              <button onClick={handleClearFilters} className={styles.applyBtn} style={{ maxWidth: '200px', marginTop: '0.5rem' }}>
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              {/* Main results */}
              {pgs.length > 0 && (
                <div className={styles.grid}>
                  {pgs.map(pg => <RoomCard key={pg.id} pg={pg} selectedCollege={college} />)}
                </div>
              )}

              {totalPages > 1 && (
                <div className={styles.pagination}>
                  {page > 1 && (
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} className={styles.pageBtn}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
                      </svg>
                      <span>Prev</span>
                    </button>
                  )}
                  <span className={styles.pageInfo}>Page {page} of {totalPages}</span>
                  {page < totalPages && (
                    <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} className={styles.pageBtn}>
                      <span>Next</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                      </svg>
                    </button>
                  )}
                </div>
              )}

              {/* ── Nearby Areas Section ───────────────── */}
              {nearbyPgs.length > 0 && (
                <div className={styles.nearbySection}>
                  <div className={styles.nearbyHeader}>
                    <div className={styles.nearbyIcon}>📍</div>
                    <div className={styles.nearbyContent}>
                      <p className={styles.nearbyTitle}>
                        {pgs.length === 0
                          ? `No rooms directly in ${selectedLocality?.name ?? 'this area'} — popular nearby options`
                          : `Also available in nearby areas`
                        }
                      </p>
                      <p className={styles.nearbySub}>Rooms located within close distance of {selectedLocality?.name ?? 'your area'}</p>
                    </div>
                  </div>
                  <div className={styles.grid}>
                    {nearbyPgs.map(pg => <RoomCard key={pg.id} pg={pg} selectedCollege={college} />)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Floating Action Button for Mobile Drawer trigger */}
      <div className={styles.mobileTriggerWrapper}>
        <label htmlFor="mobile-filter-toggle" className={styles.mobileFilterTrigger}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>Filters</span>
        </label>
      </div>

    </div>
  )
}

// ── Redesigned Room Card ───────────────────────────────────────────────────────
function RoomCard({ pg, selectedCollege }) {
  const { toggle, isSelected, isFull } = useCompare()
  const selected  = isSelected(pg.id)
  const available = pg.rooms?.filter(r => r.isAvailable) ?? []
  const minPrice  = available.length
    ? available.reduce((min, r) => r.pricePerMonth < min ? r.pricePerMonth : min, available[0].pricePerMonth)
    : null
  const cover = pg.photos?.find(p => p.isCover)?.url

  let distanceText = ''
  if (pg.latitude && pg.longitude) {
    if (selectedCollege) {
      const collegeData = findCollege(selectedCollege)
      if (collegeData) {
        const dist = getDistanceKm(pg.latitude, pg.longitude, collegeData.lat, collegeData.lng)
        distanceText = ` (~${formatDistance(dist)} to ${collegeData.name})`
      }
    } else if (pg.locality?.nearbyColleges?.length > 0) {
      let minDistance = Infinity
      let closestCollegeName = ''
      pg.locality.nearbyColleges.forEach(c => {
        const collegeData = findCollege(c)
        if (collegeData) {
          const dist = getDistanceKm(pg.latitude, pg.longitude, collegeData.lat, collegeData.lng)
          if (dist < minDistance) {
            minDistance = dist
            closestCollegeName = collegeData.name
          }
        }
      })
      if (minDistance !== Infinity) {
        distanceText = ` (~${formatDistance(minDistance)} to ${closestCollegeName})`
      }
    }
  }

  return (
    <article className={styles.card} style={{ position: 'relative' }}>
      {/* Compare toggle — sits outside the Link so it doesn't navigate */}
      <button
        onClick={e => { e.preventDefault(); e.stopPropagation(); toggle(pg) }}
        disabled={!selected && isFull}
        title={selected ? 'Remove from compare' : isFull ? 'Max 3 PGs allowed' : 'Add to compare'}
        style={{
          position: 'absolute', top: 10, left: 10, zIndex: 2,
          background: selected ? '#6366f1' : 'rgba(255,255,255,0.9)',
          border: `2px solid ${selected ? '#6366f1' : '#e2e8f0'}`,
          borderRadius: '6px', padding: '3px 7px',
          fontSize: '10px', fontWeight: 800,
          color: selected ? '#fff' : '#64748b',
          cursor: !selected && isFull ? 'not-allowed' : 'pointer',
          opacity: !selected && isFull ? 0.5 : 1,
          transition: 'all 0.15s', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', gap: '3px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
        }}
      >
        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
          <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
        </svg>
        {selected ? 'Added' : 'Compare'}
      </button>

      <Link href={`/pgs/${pg.slug}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div className={styles.cardImg}>
          {cover
            ? <img src={cover} alt={pg.name} loading="lazy" />
            : (
              <div className={styles.cardImgFb}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 4v16M2 8h20M2 17h20M22 4v16" />
                </svg>
                <span>No Photo Available</span>
              </div>
            )
          }
          <span className={`${styles.pill} ${
            pg.genderType === 'BOYS'  ? styles.pBoys :
            pg.genderType === 'GIRLS' ? styles.pGirls : styles.pCoed
          }`}>
            {pg.genderType === 'BOYS' ? 'Boys' : pg.genderType === 'GIRLS' ? 'Girls' : 'Co-ed'}
          </span>
        </div>
        
        <div className={styles.cardInfo}>
          <div className={styles.cardTop}>
            <div className={styles.cardTitleRow}>
              <p className={styles.cardName}>{pg.name}</p>
              <SaveButton 
                pgId={pg.id} 
                style={{ 
                  background: 'transparent', 
                  boxShadow: 'none', 
                  border: 'none', 
                  width: '24px', 
                  height: '24px', 
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }} 
              />
            </div>
            <p className={styles.cardLoc}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
              </svg>
              <span>{pg.locality?.name ?? 'Bhopal'}{distanceText}</span>
            </p>
            
            {/* Visual Micro badges for amenities */}
            <div className={styles.cardAmenities}>
              {pg.amenities?.wifi && <span className={`${styles.amenBadge} ${styles.amenWifi}`}>Wi-Fi</span>}
              {pg.amenities?.foodIncluded && <span className={`${styles.amenBadge} ${styles.amenFood}`}>Food</span>}
              {pg.amenities?.ac && <span className={`${styles.amenBadge} ${styles.amenAc}`}>AC</span>}
            </div>
          </div>
          
          <div className={styles.cardFoot}>
            {minPrice
              ? (
                <span className={styles.price}>
                  ₹{minPrice.toLocaleString('en-IN')}
                  <small>/mo</small>
                </span>
              )
              : <span className={styles.priceNA}>On request</span>
            }
            <span className={styles.viewBtn}>
              <span>View</span>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
              </svg>
            </span>
          </div>
        </div>
      </Link>
    </article>
  )
}
