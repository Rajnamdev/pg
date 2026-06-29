'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { API_BASE } from '@/lib/config'
import { useCompare } from '@/context/CompareContext'
import styles from './page.module.css'

export default function ComparePage() {
  return (
    <Suspense fallback={<div className={styles.loading}>Loading comparison...</div>}>
      <ComparePageContent />
    </Suspense>
  )
}

const AMENITY_LABELS = {
  wifi:         { label: 'Wi-Fi',       icon: '📶' },
  ac:           { label: 'AC',          icon: '❄️' },
  foodIncluded: { label: 'Food',        icon: '🍽️' },
  geyser:       { label: 'Geyser',      icon: '🚿' },
  laundry:      { label: 'Laundry',     icon: '👕' },
  parking:      { label: 'Parking',     icon: '🅿️' },
  cctv:         { label: 'CCTV',        icon: '📷' },
  gym:          { label: 'Gym',         icon: '💪' },
  studyRoom:    { label: 'Study Room',  icon: '📚' },
  powerBackup:  { label: 'Power Backup',icon: '🔋' },
  water24hr:    { label: '24hr Water',  icon: '💧' },
  lift:         { label: 'Lift',        icon: '🛗' },
  tv:           { label: 'TV',          icon: '📺' },
}

function CheckIcon({ yes }) {
  return yes
    ? <span className={styles.yes} aria-label="Available">✓</span>
    : <span className={styles.no}  aria-label="Not available">✗</span>
}

function ComparePageContent() {
  const searchParams  = useSearchParams()
  const { clear }     = useCompare()
  const [pgs, setPgs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const ids = (searchParams.get('ids') || '').split(',').filter(Boolean).slice(0, 3)

  useEffect(() => {
    if (!ids.length) { setLoading(false); return }
    Promise.all(
      ids.map(id =>
        fetch(`${API_BASE}/pgs`, { cache: 'no-store' })
          .then(r => r.json())
          .then(d => {
            // We need to find PG by id — fetch all PGs isn't ideal for scaling
            // but works for up to 3 items in compare. Better: a /api/pgs/bulk endpoint.
            return (d.data?.pgs ?? []).find(p => p.id === id) ?? null
          })
      )
    ).then(results => {
      setPgs(results.filter(Boolean))
      setLoading(false)
    }).catch(e => { setError('Failed to load PGs.'); setLoading(false) })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  if (loading) return <div className={styles.loading}><div className={styles.spinner} /></div>
  if (error)   return <div className={styles.empty}><p>{error}</p></div>
  if (!pgs.length) return (
    <div className={styles.empty}>
      <p>No PGs selected for comparison.</p>
      <Link href="/search" className={styles.backBtn}>Browse PGs →</Link>
    </div>
  )

  // Helpers
  const minPrice = pg => {
    const avail = pg.rooms?.filter(r => r.isAvailable) ?? []
    return avail.length ? Math.min(...avail.map(r => r.pricePerMonth)) : null
  }
  const maxPrice = pg => {
    const avail = pg.rooms?.filter(r => r.isAvailable) ?? []
    return avail.length ? Math.max(...avail.map(r => r.pricePerMonth)) : null
  }
  const roomTypes = pg => [...new Set((pg.rooms ?? []).map(r => r.type))].join(', ')
  const minDeposit = pg => {
    const avail = pg.rooms?.filter(r => r.isAvailable) ?? []
    return avail.length ? Math.min(...avail.map(r => r.depositAmount ?? 0)) : null
  }
  const cover = pg => pg.photos?.find(p => p.isCover)?.url ?? null

  const fmt = n => n != null ? `₹${Number(n).toLocaleString('en-IN')}` : 'N/A'

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <Link href="/search" className={styles.backLink}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
            </svg>
            Back to Search
          </Link>
          <h1 className={styles.title}>PG Comparison</h1>
          <p className={styles.subtitle}>Comparing {pgs.length} PG{pgs.length !== 1 ? 's' : ''} side by side</p>
        </div>
        <button className={styles.clearBtn} onClick={() => { clear(); window.history.back() }}>
          Clear & Go Back
        </button>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.rowLabel}>Feature</th>
              {pgs.map(pg => (
                <th key={pg.id} className={styles.pgHead}>
                  <div className={styles.pgCard}>
                    {cover(pg)
                      ? <img src={cover(pg)} alt={pg.name} className={styles.pgImg} />
                      : <div className={styles.pgImgFb}>🏠</div>
                    }
                    <Link href={`/pgs/${pg.slug}`} className={styles.pgName}>{pg.name}</Link>
                    <p className={styles.pgLoc}>{pg.locality?.name ?? 'Bhopal'}</p>
                    <span className={`${styles.genderBadge} ${
                      pg.genderType === 'BOYS'  ? styles.boys :
                      pg.genderType === 'GIRLS' ? styles.girls : styles.coed
                    }`}>
                      {pg.genderType === 'BOYS' ? 'Boys' : pg.genderType === 'GIRLS' ? 'Girls' : 'Co-ed'}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {/* Pricing */}
            <tr className={styles.sectionRow}><td colSpan={pgs.length + 1}>💰 Pricing</td></tr>

            <tr>
              <td className={styles.rowLabel}>Min Rent</td>
              {pgs.map(pg => <td key={pg.id} className={styles.cell}>{fmt(minPrice(pg))}<small>/mo</small></td>)}
            </tr>
            <tr>
              <td className={styles.rowLabel}>Max Rent</td>
              {pgs.map(pg => <td key={pg.id} className={styles.cell}>{fmt(maxPrice(pg))}<small>/mo</small></td>)}
            </tr>
            <tr>
              <td className={styles.rowLabel}>Min Deposit</td>
              {pgs.map(pg => <td key={pg.id} className={styles.cell}>{fmt(minDeposit(pg))}</td>)}
            </tr>

            {/* Room Options */}
            <tr className={styles.sectionRow}><td colSpan={pgs.length + 1}>🛏️ Room Options</td></tr>
            <tr>
              <td className={styles.rowLabel}>Sharing Types</td>
              {pgs.map(pg => <td key={pg.id} className={styles.cell}>{roomTypes(pg) || 'N/A'}</td>)}
            </tr>
            <tr>
              <td className={styles.rowLabel}>Available Beds</td>
              {pgs.map(pg => {
                const beds = (pg.rooms ?? []).filter(r => r.isAvailable).reduce((s, r) => s + (r.availableBeds ?? 0), 0)
                return <td key={pg.id} className={styles.cell}>{beds > 0 ? beds : 'Check PG'}</td>
              })}
            </tr>

            {/* Amenities */}
            <tr className={styles.sectionRow}><td colSpan={pgs.length + 1}>✨ Amenities</td></tr>
            {Object.entries(AMENITY_LABELS).map(([key, { label, icon }]) => (
              <tr key={key}>
                <td className={styles.rowLabel}>{icon} {label}</td>
                {pgs.map(pg => (
                  <td key={pg.id} className={styles.cell}>
                    <CheckIcon yes={pg.amenities?.[key]} />
                  </td>
                ))}
              </tr>
            ))}

            {/* Rules */}
            <tr className={styles.sectionRow}><td colSpan={pgs.length + 1}>📋 House Rules</td></tr>
            {[
              ['smokingAllowed',  '🚬 Smoking'],
              ['drinkingAllowed', '🍺 Drinking'],
              ['cookingAllowed',  '🍳 Cooking'],
              ['visitorsAllowed', '👥 Visitors'],
            ].map(([key, label]) => (
              <tr key={key}>
                <td className={styles.rowLabel}>{label}</td>
                {pgs.map(pg => (
                  <td key={pg.id} className={styles.cell}>
                    <CheckIcon yes={pg.rules?.[key]} />
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className={styles.rowLabel}>⏰ Curfew</td>
              {pgs.map(pg => (
                <td key={pg.id} className={styles.cell}>
                  {pg.rules?.curfewTime ?? '—'}
                </td>
              ))}
            </tr>

            {/* Action row */}
            <tr>
              <td className={styles.rowLabel}></td>
              {pgs.map(pg => (
                <td key={pg.id} className={styles.cell}>
                  <Link href={`/pgs/${pg.slug}`} className={styles.viewBtn}>
                    View Details →
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
