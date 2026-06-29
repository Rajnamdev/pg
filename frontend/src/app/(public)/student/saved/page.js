'use client'
import { useStudentAuth } from '@/hooks/useStudentAuth'
import Link from 'next/link'
import styles from './page.module.css'

export default function StudentSavedPage() {
  const { student, loading, savedPgs, toggleSavePg, setLoginModalOpen } = useStudentAuth()

  if (loading) {
    return (
      <div className={styles.page}>
        <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <div className="spinner" />
        </div>
      </div>
    )
  }

  if (!student) {
    return (
      <div className={styles.page}>
        <div className="container">
          <div className={styles.emptyState}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</div>
            <h2 className={styles.emptyTitle}>Authentication Required</h2>
            <p className={styles.emptyDesc}>
              Please sign in to view your bookmarked PG listings.
            </p>
            <button className="btn btn-primary" onClick={() => setLoginModalOpen(true)} style={{ marginTop: '1rem' }}>
              Student Login
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <h1 className={styles.title}>Saved PGs</h1>

        {savedPgs.length === 0 ? (
          <div className={styles.emptyState}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem', display: 'flex', justifyContent: 'center' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <h2 className={styles.emptyTitle}>No Saved Listings</h2>
            <p className={styles.emptyDesc}>
              Explore student hostels and PGs in Bhopal, and save your favorites to view them later.
            </p>
            <Link href="/search" className="btn btn-primary">
              Browse Listings
            </Link>
          </div>
        ) : (
          <div className={styles.grid}>
            {savedPgs.map((pg) => {
              const coverPhoto = pg.photos?.find(p => p.isCover)?.url || pg.photos?.[0]?.url || null
              const availableRooms = pg.rooms?.filter(r => r.isAvailable) ?? []
              const minPriceRaw = availableRooms.length
                ? availableRooms.reduce((min, r) => r.pricePerMonth < min ? r.pricePerMonth : min, availableRooms[0].pricePerMonth)
                : null
              const minPrice = minPriceRaw && isFinite(minPriceRaw) ? minPriceRaw : null

              return (
                <div key={pg.id} className={styles.card}>
                  <div className={styles.imgWrapper}>
                    {coverPhoto
                      ? <img src={coverPhoto} alt={pg.name} className={styles.img} />
                      : <div className={styles.imgPlaceholder} aria-hidden="true">
                          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="1.5">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                            <polyline points="9 22 9 12 15 12 15 22"/>
                          </svg>
                        </div>
                    }
                    <div className={styles.badges}>
                      <span className={`badge ${pg.genderType === 'BOYS' ? 'badge-primary' : pg.genderType === 'GIRLS' ? 'badge-error' : 'badge-success'}`}>
                        {pg.genderType === 'BOYS' ? 'Boys' : pg.genderType === 'GIRLS' ? 'Girls' : 'Co-ed'}
                      </span>
                    </div>
                  </div>

                  <div className={styles.cardContent}>
                    <div className={styles.locality}>{pg.locality?.name || pg.city}</div>
                    <Link href={`/pgs/${pg.slug}`} style={{ textDecoration: 'none' }}>
                      <h3 className={styles.pgName}>{pg.name}</h3>
                    </Link>
                    <p className={styles.address}>📍 {pg.address}</p>

                    <div className={styles.footer}>
                      <div>
                        {minPrice ? (
                          <div className={styles.price}>
                            ₹{minPrice.toLocaleString('en-IN')}
                            <span className={styles.priceUnit}>/month</span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>No rooms available</span>
                        )}
                      </div>

                      <button 
                        className={styles.unsaveBtn} 
                        onClick={() => toggleSavePg(pg.id)}
                        title="Remove Bookmark"
                        aria-label="Remove Bookmark"
                      >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="var(--color-primary)" stroke="var(--color-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}